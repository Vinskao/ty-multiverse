// 傷害計算服務
import { safeJsonParse } from '../../common/utils';
import { SERVICE_KEYS } from '../../common/constants/serviceKeys';

export interface DamageResponse {
  requestId: string;
  message: string;
  status: string;
}

class DamageService {
  private static instance: DamageService;
  private cacheKey = 'damage_cache';
  private cacheExpiryKey = 'damage_cache_expiry';
  private cacheDuration = 2 * 60 * 1000; // 2分鐘緩存

  private constructor() {}

  static getInstance(): DamageService {
    if (!DamageService.instance) {
      DamageService.instance = new DamageService();
    }
    return DamageService.instance;
  }

  // 獲取角色傷害值（帶緩存）
  async getCharacterDamage(characterName: string): Promise<number> {
    try {
      // 檢查緩存
      const cached = this.getCachedDamage(characterName);
      if (cached !== null) {
        return cached;
      }

      // 從 API 獲取數據
      const damage = await this.fetchDamageFromAPI(characterName);
      
      // 緩存數據
      this.cacheDamage(characterName, damage);
      
      return damage;
    } catch (error) {
      console.error(`❌ 獲取 ${characterName} 傷害值失敗:`, error);
      throw error;
    }
  }

  /**
   * 一次取得多個角色的總戰力。逐一查詢 181 人要約 40 秒，批次一次約 1 秒，結果相同（2026-12-24 正式環境逐筆比對）。
   * 批次漏掉的人才逐一補查；仍查不到的不會出現在結果裡，由呼叫端決定替代值。
   */
  async getDamageForAll(names: string[]): Promise<Map<string, number>> {
    const found = new Map<string, number>();
    const missing: string[] = [];
    for (const name of new Set(names)) {
      const cached = this.getCachedDamage(name);
      if (cached !== null) found.set(name, cached); else missing.push(name);
    }
    if (!missing.length) return found;

    try {
      const { apiService } = await import('./apiService');
      const { config } = await import('../core/config');
      const response = await apiService.request({
        url: `${config.api.gatewayUrl || config.api.baseUrl}/people/batchDamageWithWeapon`,
        method: 'POST', auth: true, body: { names: missing }, serviceKey: SERVICE_KEYS.GATEWAY,
      });
      const body = response.data as any;
      const results = body?.damageResults ?? body?.data?.damageResults ?? {};
      for (const name of missing) {
        if (!Number.isFinite(results[name])) continue;
        found.set(name, results[name]);
        this.cacheDamage(name, results[name]);
      }
    } catch (error) {
      console.warn('批次戰力查詢失敗，改為逐一查詢:', error);
    }

    const rest = missing.filter((name) => !found.has(name));
    await Promise.all(Array.from({ length: Math.min(5, rest.length) }, async () => {
      for (let name = rest.shift(); name !== undefined; name = rest.shift()) {
        const damage = await this.getCharacterDamage(name).catch(() => null);
        if (damage !== null) found.set(name, damage);
      }
    }));
    return found;
  }

  // 從 API 獲取傷害值（現在是同步API）
  private async fetchDamageFromAPI(characterName: string): Promise<number> {
    const serviceManager = (await import('../core/serviceManager')).default.getInstance();

    return await serviceManager.executeAPI(async () => {
      const { apiService } = await import('./apiService');
      const { config } = await import('../core/config');
      
      // 使用 Gateway URL（優先）
      const baseUrl = config.api.gatewayUrl || config.api.baseUrl;

      const response = await apiService.request({
        url: `${baseUrl}/people/damageWithWeapon?name=${encodeURIComponent(characterName)}`,
        method: 'GET',
        auth: true,
        headers: {
          'Accept': 'application/json'
        },
        serviceKey: SERVICE_KEYS.BACKEND
      });

      const data = response.data;
      console.log(`📥 傷害計算響應:`, data);

      // 檢查是否為數字
      if (typeof data === 'number') {
        console.log(`✅ 收到直接傷害值: ${data}`);
        return data;
      }

      // 檢查是否為字符串數字
      const damageValue = parseInt(String(data), 10);
      if (!isNaN(damageValue)) {
        return damageValue;
      }

      // 如果是對象，嘗試提取數值
      if (typeof data === 'object' && data !== null) {
        const possibleFields = ['damage', 'value', 'result', 'totalDamage'];
        for (const field of possibleFields) {
          if (data[field] !== undefined) {
            const fieldValue = parseInt(String(data[field]), 10);
            if (!isNaN(fieldValue)) {
              console.log(`✅ 從字段 ${field} 解析傷害值: ${fieldValue}`);
              return fieldValue;
            }
          }
        }
      }

      console.error('❌ 未知的傷害數據格式:', data);
      throw new Error('傷害計算 API 返回無效數據格式');
    }, `DamageService.getCharacterDamage.${characterName}`);
  }



  // 解析傷害值
  private parseDamageValue(result: any): number {
    // 嘗試不同的數據結構
    if (typeof result === 'number') {
      return result;
    }
    
    if (typeof result === 'string') {
      const parsed = parseInt(result, 10);
      if (!isNaN(parsed)) {
        return parsed;
      }
    }
    
    if (result && typeof result === 'object') {
      // 檢查 data 字段
      if (result.data !== undefined) {
        const dataValue = this.parseDamageValue(result.data);
        if (dataValue !== null) {
          return dataValue;
        }
      }
      
      // 檢查 damage 字段
      if (result.damage !== undefined) {
        const damageValue = this.parseDamageValue(result.damage);
        if (damageValue !== null) {
          return damageValue;
        }
      }
      
      // 檢查 value 字段
      if (result.value !== undefined) {
        const valueValue = this.parseDamageValue(result.value);
        if (valueValue !== null) {
          return valueValue;
        }
      }
      
      // 嘗試解析 JSON 字符串
      if (typeof result === 'string') {
        const parsed = safeJsonParse(result, null);
        if (parsed !== null) {
          return this.parseDamageValue(parsed);
        }
      }
    }
    
    console.error('❌ 無法解析傷害值:', result);
    throw new Error('無法解析傷害值');
  }

  // 獲取緩存的傷害值
  private getCachedDamage(characterName: string): number | null {
    try {
      const cacheKey = `${this.cacheKey}_${characterName}`;
      const expiryKey = `${this.cacheExpiryKey}_${characterName}`;
      
      const expiry = localStorage.getItem(expiryKey);
      if (!expiry) return null;
      
      const expiryTime = parseInt(expiry);
      if (Date.now() > expiryTime) {
        this.clearDamageCache(characterName);
        return null;
      }
      
      const cached = localStorage.getItem(cacheKey);
      if (!cached) return null;
      
      return parseInt(cached, 10);
    } catch (error) {
      console.error('讀取傷害緩存失敗:', error);
      return null;
    }
  }

  // 緩存傷害值
  private cacheDamage(characterName: string, damage: number): void {
    try {
      const cacheKey = `${this.cacheKey}_${characterName}`;
      const expiryKey = `${this.cacheExpiryKey}_${characterName}`;
      
      const expiry = Date.now() + this.cacheDuration;
      localStorage.setItem(cacheKey, damage.toString());
      localStorage.setItem(expiryKey, expiry.toString());
    } catch (error) {
      console.error('緩存傷害數據失敗:', error);
    }
  }

  // 清除傷害緩存
  clearDamageCache(characterName?: string): void {
    try {
      if (characterName) {
        const cacheKey = `${this.cacheKey}_${characterName}`;
        const expiryKey = `${this.cacheExpiryKey}_${characterName}`;
        localStorage.removeItem(cacheKey);
        localStorage.removeItem(expiryKey);
      } else {
        // 清除所有傷害緩存
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
          if (key.startsWith(this.cacheKey) || key.startsWith(this.cacheExpiryKey)) {
            localStorage.removeItem(key);
          }
        });
        console.log('所有傷害緩存已清除');
      }
    } catch (error) {
      console.error('清除傷害緩存失敗:', error);
    }
  }

  // 強制刷新傷害值
  async refreshDamage(characterName: string): Promise<number> {
    console.log(`🔄 強制刷新 ${characterName} 的傷害值...`);
    this.clearDamageCache(characterName);
    return await this.getCharacterDamage(characterName);
  }
}

export default DamageService;
