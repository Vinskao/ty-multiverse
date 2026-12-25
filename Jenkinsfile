pipeline {
    // GitHub Actions builds the image (.github/workflows/image.yml); this job only deploys that commit.
    agent {
        kubernetes {
            inheritFrom 'default'
            defaultContainer 'jnlp'
            yaml '''
apiVersion: v1
kind: Pod
spec:
  activeDeadlineSeconds: 3600
  serviceAccountName: jenkins-admin
  containers:
  - name: python
    image: docker.io/library/python:3.12-alpine
    command: ["cat"]
    tty: true
  - name: kubectl
    image: docker.io/bitnami/kubectl:latest
    command: ["/bin/sh", "-c", "while true; do sleep 30; done"]
    tty: true
    securityContext:
      runAsUser: 0
  - name: jnlp
    image: docker.io/jenkins/inbound-agent:3309.v27b_9314fd1a_4-1-jdk21
'''
        }
    }
    parameters {
        booleanParam(name: 'ROLLBACK_DRILL', defaultValue: false,
            description: 'Force the post-deploy smoke test to fail, to prove the automatic rollback puts the previous image back.')
    }
    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 55, unit: 'MINUTES')
    }
    stages {
        stage('Wait for GitHub Actions') {
            steps {
                container('python') {
                    withCredentials([string(credentialsId: 'GITHUB_TOKEN', variable: 'GITHUB_TOKEN')]) {
                        sh 'rm -f deploy-commit && python scripts/deploy_wait.py'
                    }
                }
            }
        }

				stage('Deploy to Kubernetes') {
            when { expression { fileExists('deploy-commit') } }
			steps {
				container('kubectl') {
					script {
                        // Address of the founder's character sheet, for 「同步全部」. Optional: without it the site only refuses to sync.
                        try {
                            withCredentials([string(credentialsId: 'CHARACTER_SHEET_URL', variable: 'CHARACTER_SHEET_URL')]) {
                                sh '''
                                    if [ -n "${CHARACTER_SHEET_URL}" ]; then
                                        kubectl create secret generic character-sheet \
                                            --from-literal=CHARACTER_SHEET_URL="${CHARACTER_SHEET_URL}" \
                                            --dry-run=client -o yaml | kubectl apply -f - -n default
                                    fi
                                '''
                            }
                        } catch (err) {
                            echo 'Character sheet address not configured; keeping what is there'
                        }
                        withCredentials([
                            string(credentialsId: 'MARKET_INTERNAL_SECRET', variable: 'MARKET_INTERNAL_SECRET')
                        ]) {
                            sh '''
                                # 建立或更新 market-internal-secret
                                # 防呆：credential 為空時不要覆寫既有 secret（避免把有效值清成空字串，
                                # 這正是先前 Usage/Portfolio 顯示不出資料的根因）
                                if [ -n "${MARKET_INTERNAL_SECRET}" ]; then
                                    kubectl create secret generic market-internal-secret \
                                        --from-literal=MARKET_INTERNAL_SECRET="${MARKET_INTERNAL_SECRET}" \
                                        --dry-run=client -o yaml | kubectl apply -f - -n default
                                else
                                    echo "WARNING: MARKET_INTERNAL_SECRET credential is empty; keeping existing market-internal-secret unchanged"
                                fi

                                # 將 MARKET_INTERNAL_SECRET 和 MAYA_SAWA_INTERNAL_URL 注入 deployment spec
                                # strategic merge patch 會依 name 合併，已存在則更新，不存在則新增（冪等）
                                kubectl patch deployment ty-multiverse-frontend -n default --type=strategic -p \
                                  '{"spec":{"template":{"spec":{"containers":[{"name":"ty-multiverse-frontend","env":[{"name":"MARKET_INTERNAL_SECRET","valueFrom":{"secretKeyRef":{"name":"market-internal-secret","key":"MARKET_INTERNAL_SECRET"}}},{"name":"MAYA_SAWA_INTERNAL_URL","value":"http://maya-sawa/maya-sawa"},{"name":"CHARACTER_SHEET_URL","valueFrom":{"secretKeyRef":{"name":"character-sheet","key":"CHARACTER_SHEET_URL","optional":true}}},{"name":"BRIEF_MAIL_SMTP_HOST","valueFrom":{"secretKeyRef":{"name":"brief-mail-credentials","key":"BRIEF_MAIL_SMTP_HOST","optional":true}}},{"name":"BRIEF_MAIL_SMTP_USERNAME","valueFrom":{"secretKeyRef":{"name":"brief-mail-credentials","key":"BRIEF_MAIL_SMTP_USERNAME","optional":true}}},{"name":"BRIEF_MAIL_SMTP_PASSWORD","valueFrom":{"secretKeyRef":{"name":"brief-mail-credentials","key":"BRIEF_MAIL_SMTP_PASSWORD","optional":true}}},{"name":"BRIEF_MAIL_FROM","valueFrom":{"secretKeyRef":{"name":"brief-mail-credentials","key":"BRIEF_MAIL_FROM","optional":true}}}]}]}}}}'

                                # 網址換了才會重啟：把 secret 的版本寫進 pod 註記，內容沒變就不動
                                SHEET_VERSION=$(kubectl get secret character-sheet -n default -o jsonpath='{.metadata.resourceVersion}' 2>/dev/null || true)
                                kubectl patch deployment ty-multiverse-frontend -n default --type=merge -p \
                                  '{"spec":{"template":{"metadata":{"annotations":{"character-sheet-version":"'"${SHEET_VERSION}"'"}}}}}'

                                # 滾動更新 + readiness：新 pod 就緒後才關舊 pod（2026-11-08 Recreate 造成全站 503 約一小時）
                                kubectl patch deployment ty-multiverse-frontend -n default --type=strategic -p \
                                  '{"spec":{"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":1,"maxUnavailable":0}},"template":{"spec":{"containers":[{"name":"ty-multiverse-frontend","readinessProbe":{"httpGet":{"path":"/robots.txt","port":4321},"initialDelaySeconds":5,"periodSeconds":5,"timeoutSeconds":5,"failureThreshold":6},"resources":{"limits":{"cpu":"500m"}}}]}}}}'

                                # 記下目前映像，冒煙失敗時放回去
                                sh scripts/rollback_previous.sh record ty-multiverse-frontend ty-multiverse-frontend default || true

                                # 更新部署
                                kubectl set image deployment/ty-multiverse-frontend "ty-multiverse-frontend=ghcr.io/vinskao/ty-multiverse-frontend:sha-$(cut -c1-12 deploy-commit)" -n default

                                # 等待部署完成
                                kubectl rollout status deployment/ty-multiverse-frontend --timeout=300s

                                # 驗證部署
                                kubectl get deployments -n default
                            '''
                        }
                    }
				}
			}
		}
        stage('Smoke test production') {
            when { expression { fileExists('deploy-commit') } }
            steps {
                container('python') {
                    script {
                        if (params.ROLLBACK_DRILL) {
                            error('Rollback drill: forcing the smoke test to fail')
                        }
                    }
                    // Read-only: only the SSR home page, so an outage elsewhere never rolls back a good frontend.
                    sh '''
                        apk add --no-cache curl >/dev/null
                        sh scripts/smoke_check.sh GET https://tymultiverse.cc/ 200 '</html>'
                    '''
                }
            }
            post {
                failure {
                    // The new version is live but broken: put the previous image back. The build stays red.
                    container('kubectl') {
                        sh 'sh scripts/rollback_previous.sh restore ty-multiverse-frontend ty-multiverse-frontend default'
                    }
                }
            }
        }
    }
    post {
        always {
            cleanWs()
        }
    }
}
