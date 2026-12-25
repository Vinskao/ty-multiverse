// Every lesson has the same three steps (docs/PAGE_SYSTEM.md): understand it, compare it with today's figures, test yourself.
// Only the server reads this file, so the texts are not part of what a visitor's browser downloads.
export type Both = { zh: string; en: string };
export type Answer = Both & { ok?: true; why: Both };
export interface Lesson {
  id: string;
  question: Both;
  points: Both[];
  /** The mistake most people make with it. */
  trap: Both;
  code?: string;
  /** Chapters worth knowing, one line each. */
  chapters?: { title: Both; items: { term: Both; note: Both }[] }[];
  see: { href: string; label: Both; look: Both };
  check: { ask: Both; answers: Answer[] };
  source: { name: Both; url: string };
}

const b = (zh: string, en: string): Both => ({ zh, en });

export const LESSONS: Lesson[] = [
  {
    id: 'inflation',
    question: b('物價漲多少，市場為什麼在意？', 'Why does the market care how fast prices rise?'),
    points: [
      b('CPI 量的是一般家庭買的一籃商品和服務，PPI 量的是生產者賣出的價格。兩個都是指數，要看的是變化幅度，不是指數本身。', 'CPI follows a basket of goods and services that households buy; PPI follows the prices producers receive. Both are indexes, so read the change, not the level.'),
      b('年增率跟去年同一個月比，適合看趨勢。月增率跟上個月比，適合看最近有沒有轉向。兩種數字不能放在一起比大小。', 'The yearly rate compares with the same month a year ago and shows the trend. The monthly rate compares with last month and shows a recent turn. Never compare one with the other.'),
      b('核心 CPI 拿掉波動大的項目，比較看得出長期方向。美國排除食品和能源，台灣排除蔬果和能源。', 'Core CPI leaves out the items that swing the most, so the direction is easier to see. The U.S. leaves out food and energy; Taiwan leaves out fruit, vegetables and energy.'),
      b('通膨高於央行的目標時，央行比較可能把利率維持在高檔，這會壓低股票願意給的本益比。', 'When inflation is above the target, a central bank is more likely to keep rates high, and that lowers the price investors will pay for the same earnings.'),
    ],
    trap: b('年增率下降不等於東西變便宜，只是漲得比較慢。', 'A falling yearly rate does not mean things got cheaper. They are still rising, only more slowly.'),
    see: { href: '/macro/#macro-chains', label: b('總體經濟的邏輯鏈', 'The logic chains on the Macro page'), look: b('找到通膨那一段，先看最新一期的年增率，再看前一期，判斷是加速還是減速。', 'Find the inflation part. Read the latest yearly rate, then the one before it, and decide whether it is speeding up or slowing down.') },
    check: { ask: b('CPI 年增率從 3.5% 降到 2.8%，代表什麼？', 'The yearly CPI rate falls from 3.5% to 2.8%. What does that mean?'), answers: [
      { ...b('物價比一年前便宜', 'Prices are lower than a year ago'), why: b('年增率還是正的，物價仍然比一年前高 2.8%。', 'The rate is still positive: prices are 2.8% higher than a year ago.') },
      { ...b('物價還在漲，但漲得比較慢', 'Prices are still rising, but more slowly'), ok: true, why: b('對。年增率變小，漲幅縮小，但方向還是往上。', 'Right. The increase is smaller, but the direction is still up.') },
      { ...b('央行下個月一定會降息', 'The central bank will cut rates next month'), why: b('央行還會看就業、薪資和其他物價指標，一個數字不能決定。', 'A central bank also looks at jobs, wages and other prices. One figure does not decide it.') },
    ] },
    source: { name: b('美國勞工統計局：CPI 常見問題', 'U.S. Bureau of Labor Statistics: CPI questions and answers'), url: 'https://www.bls.gov/cpi/questions-and-answers.htm' },
  },
  {
    id: 'rates',
    question: b('政策利率和債券殖利率，差在哪裡？', 'How do policy rates and bond yields differ?'),
    points: [
      b('政策利率由央行決定，影響的是很短期的借錢成本。', 'A central bank sets the policy rate. It steers the cost of borrowing for very short periods.'),
      b('債券殖利率由市場買賣決定，反映大家對未來利率、通膨和風險的看法。', 'Bond yields are set by buying and selling. They reflect what people expect of future rates, inflation and risk.'),
      b('債券價格和殖利率走相反方向：價格跌，殖利率就升。', 'Bond prices and yields move in opposite directions: when the price falls, the yield rises.'),
      b('10 年期公債殖利率常用來折算未來的獲利。它上升時，獲利在很多年以後的成長股受影響比較大。', 'The 10-year government yield is often used to discount future earnings. When it rises, growth stocks whose earnings lie years ahead are hit harder.'),
    ],
    trap: b('央行降息，長天期殖利率不一定跟著降。市場如果擔心通膨或政府借太多錢，長天期反而可能上升。', 'A rate cut does not always bring long-term yields down. If the market worries about inflation or heavy government borrowing, they can rise instead.'),
    see: { href: '/macro/#macro-chains', label: b('總體經濟的邏輯鏈', 'The logic chains on the Macro page'), look: b('比較政策利率和 10 年期殖利率，看兩條線最近是同方向還是反方向。', 'Compare the policy rate with the 10-year yield and see whether they have moved together or apart lately.') },
    check: { ask: b('市場殖利率上升時，已經發行的固定利率債券，價格會怎樣？', 'Market yields rise. What happens to the price of a fixed-rate bond that already exists?'), answers: [
      { ...b('上漲', 'It rises'), why: b('新債券給的利息更高，舊債券沒有理由賣得更貴。', 'New bonds pay more interest, so nobody pays extra for the old one.') },
      { ...b('下跌', 'It falls'), ok: true, why: b('對。舊債券的利息固定，要降價才有人買。', 'Right. Its interest is fixed, so it must get cheaper to find a buyer.') },
      { ...b('不變', 'It stays the same'), why: b('到期時還本的金額不變，但在到期前，價格每天都會隨殖利率變動。', 'The amount repaid at the end does not change, but until then the price moves with yields every day.') },
    ] },
    source: { name: b('美國聯準會：公開市場操作', 'Federal Reserve: open market operations'), url: 'https://www.federalreserve.gov/monetarypolicy/openmarket.htm' },
  },
  {
    id: 'employment',
    question: b('就業和消費數字，怎麼看出景氣？', 'What do jobs and spending say about the economy?'),
    points: [
      b('美國每月的就業報告來自兩份調查：非農就業人數問的是企業，失業率問的是家庭，所以兩個數字偶爾會不同方向。', 'The monthly U.S. jobs report uses two surveys: payrolls ask employers, the unemployment rate asks households. That is why the two sometimes disagree.'),
      b('失業率是「想工作、正在找，但還沒找到」的人，除以勞動力。沒在找工作的人不算在裡面。', 'The unemployment rate is the people who want a job and are looking for one, divided by the labor force. People who are not looking are not counted.'),
      b('零售銷售看的是大家花了多少錢。美國公布的數字沒有扣掉物價上漲，物價漲也會讓它變大。', 'Retail sales show how much people spent. The U.S. figure is not adjusted for prices, so higher prices also make it bigger.'),
      b('就業好、消費強，企業營收比較有支撐，但也可能讓央行晚一點降息。', 'Strong jobs and spending support company revenue, but they can also make a central bank wait longer before cutting rates.'),
    ],
    trap: b('失業率下降不一定是好消息，也可能是有人放棄找工作，不再算進勞動力。', 'A lower unemployment rate is not always good news. Some people may have stopped looking and left the labor force.'),
    see: { href: '/macro/#macro-chains', label: b('總體經濟的邏輯鏈', 'The logic chains on the Macro page'), look: b('把就業人數和失業率一起看，兩個同方向時，判斷比較可靠。', 'Read payrolls and the unemployment rate together. The signal is stronger when both point the same way.') },
    check: { ask: b('失業率下降，同時勞動力人數也減少，最合理的解讀是？', 'The unemployment rate falls while the labor force shrinks. What is the best reading?'), answers: [
      { ...b('就業市場一定變好了', 'The job market must have improved'), why: b('不一定。要看就業人數有沒有增加。', 'Not necessarily. Check whether the number of people with jobs went up.') },
      { ...b('可能有人不再找工作，要再看就業人數', 'Some people may have stopped looking; check payrolls too'), ok: true, why: b('對。分母和分子都變小，失業率也會下降。', 'Right. When both parts of the fraction shrink, the rate can fall as well.') },
      { ...b('物價一定會上漲', 'Prices must rise'), why: b('失業率和物價有關係，但一個月的變化推不出這個結論。', 'The two are related, but one month of change cannot tell you that.') },
    ] },
    source: { name: b('美國勞工統計局：就業統計的定義', 'U.S. Bureau of Labor Statistics: labor force definitions'), url: 'https://www.bls.gov/cps/definitions.htm' },
  },
  {
    id: 'trade',
    question: b('匯率變動，對台灣公司是好是壞？', 'Is a currency move good or bad for a Taiwan company?'),
    points: [
      b('出口減進口是貿易餘額。台灣的出口以電子和資通訊產品為主，所以出口也是科技需求的溫度計。', 'Exports minus imports is the trade balance. Taiwan mostly exports electronics and communication products, so exports are also a gauge of tech demand.'),
      b('美元兌台幣從 31 變成 32，代表一美元能換更多台幣，也就是台幣貶值。', 'When the dollar moves from 31 to 32 Taiwan dollars, one U.S. dollar buys more of them: the Taiwan dollar has weakened.'),
      b('收美元、付台幣的出口公司，在台幣貶值時換回來的台幣比較多，毛利率通常受惠。', 'An exporter paid in U.S. dollars with costs in Taiwan dollars receives more when the Taiwan dollar weakens, which usually helps its gross margin.'),
      b('外資買賣台股要換匯，所以匯率也常和外資的進出一起動。', 'Foreign investors must exchange money to trade Taiwan stocks, so the currency often moves together with their buying and selling.'),
    ],
    trap: b('台幣貶值不是對所有公司都好。買進口原料、借美元的公司，成本反而變高。', 'A weaker Taiwan dollar does not help everyone. Companies that import materials or owe U.S. dollars pay more.'),
    see: { href: '/macro/#macro-chains', label: b('總體經濟的邏輯鏈', 'The logic chains on the Macro page'), look: b('看新台幣匯率最近的方向，再想一家你熟悉的公司：它收什麼貨幣、付什麼貨幣？', 'See which way the Taiwan dollar has moved lately. Then take a company you know: which currency is it paid in, and which does it pay with?') },
    check: { ask: b('美元兌台幣從 31 升到 32，台幣是升值還是貶值？', 'The dollar goes from 31 to 32 Taiwan dollars. Has the Taiwan dollar strengthened or weakened?'), answers: [
      { ...b('升值，因為數字變大', 'Strengthened, because the number went up'), why: b('變大的是美元的價格，不是台幣的價格。', 'What went up is the price of the U.S. dollar, not of the Taiwan dollar.') },
      { ...b('貶值，因為同樣一美元要付更多台幣', 'Weakened, because one U.S. dollar now costs more'), ok: true, why: b('對。看匯率先問：這是誰的價格？', 'Right. With any exchange rate, first ask whose price it is.') },
      { ...b('沒有變，只是換算單位', 'No change, only a different unit'), why: b('單位相同，價格確實變了。', 'The unit is the same; the price really changed.') },
    ] },
    source: { name: b('中央銀行（台灣）', 'Central Bank of the Republic of China (Taiwan)'), url: 'https://www.cbc.gov.tw/tw/mp-1.html' },
  },
  {
    id: 'semiconductor',
    question: b('一顆晶片從設計到出貨，經過哪些公司？', 'Which companies does a chip pass through before it ships?'),
    points: [
      b('IC 設計公司畫出電路，晶圓代工廠把電路做在矽晶圓上，封測廠再切割、封裝和測試。', 'A design company draws the circuit, a foundry builds it on a silicon wafer, and a packaging and test company cuts, packages and tests it.'),
      b('晶圓廠內分三段：前段做電晶體，中段做接點，後段做一層層的金屬導線。', 'Inside the fab there are three parts: the front end makes the transistors, the middle makes the contacts, and the back end adds layers of metal wiring.'),
      b('設備和材料公司供應每一段。晶圓廠要擴產，得先蓋廠房、買設備，所以廠務和設備公司通常先接到訂單。', 'Equipment and material suppliers serve every part. A fab that expands must first build and equip its plant, so facility and equipment companies usually get their orders first.'),
      b('AI 晶片把運算晶片和 HBM 記憶體放得很近。CoWoS 是台積電把兩者封裝在一起的技術。', 'AI chips keep the processor very close to HBM memory. CoWoS is the TSMC technology that packages the two together.'),
    ],
    trap: b('同一條供應鏈的公司，營收不會同時反應。設備公司現在的訂單，對應的是晶圓廠之後的產能。', 'Companies in one supply chain do not react at the same time. Equipment orders today stand for fab capacity that comes later.'),
    chapters: [
      { title: b('產業與晶圓製造', 'The industry and wafer making'), items: [
        { term: b('IC 設計', 'Chip design'), note: b('只畫電路、不蓋工廠的公司，也叫 fabless。', 'Companies that draw circuits and own no fab, also called fabless.') },
        { term: b('晶圓代工', 'Foundry'), note: b('替別人製造晶片，不賣自己品牌的晶片。', 'Makes chips for others and sells none under its own name.') },
        { term: b('8 吋與 12 吋矽晶圓', '8-inch and 12-inch wafers'), note: b('12 吋的面積是 8 吋的 2.25 倍，一片能切出更多晶片；先進製程用 12 吋。', 'A 12-inch wafer has 2.25 times the area, so it yields more chips; advanced processes use it.') },
        { term: b('廠務', 'Facilities'), note: b('無塵室、純水、氣體和電力，工廠開工前就要完成。', 'Clean rooms, pure water, gases and power, all needed before a fab can start.') },
      ] },
      { title: b('製程、設備與零件', 'Processes, equipment and parts'), items: [
        { term: b('薄膜沉積：PVD、CVD、ALD', 'Deposition: PVD, CVD, ALD'), note: b('在晶圓上鋪一層薄膜。ALD 一次只長一個原子層，最薄也最均勻。', 'Lays a thin film on the wafer. ALD adds one atomic layer at a time, the thinnest and most even.') },
        { term: b('乾蝕刻與濕蝕刻', 'Dry and wet etching'), note: b('把不要的部分去掉。乾式用電漿，線條比較直；濕式用化學液。', 'Removes what is not wanted. Dry etching uses plasma and cuts straighter lines; wet etching uses liquids.') },
        { term: b('離子植入與摻雜', 'Ion implantation and doping'), note: b('把特定原子打進矽裡，改變它的導電方式。', 'Shoots chosen atoms into silicon to change how it conducts.') },
        { term: b('CMP 化學機械平坦化', 'CMP, chemical-mechanical planarization'), note: b('每疊一層就磨平一次，下一層才對得準。', 'Polishes each layer flat so that the next one lines up.') },
      ] },
      { title: b('材料、潔淨與良率', 'Materials, cleanliness and yield'), items: [
        { term: b('靶材、特殊氣體與化學品', 'Targets, special gases and chemicals'), note: b('每片晶圓都會用掉的耗材，用量跟著產能利用率走。', 'Used up by every wafer, so demand follows how busy the fabs are.') },
        { term: b('石英、陶瓷與 O 型環', 'Quartz, ceramics and O-rings'), note: b('設備腔體裡的零件，用久了要更換。', 'Parts inside the chambers that wear out and are replaced.') },
        { term: b('良率', 'Yield'), note: b('一片晶圓上能用的晶片比例。良率越高，每顆成本越低。', 'The share of working chips on a wafer. A higher yield means a lower cost per chip.') },
      ] },
      { title: b('封裝與應用', 'Packaging and use'), items: [
        { term: b('HBM', 'HBM'), note: b('把多層 DRAM 疊起來的記憶體，資料通道很寬，給 AI 晶片使用。', 'Stacked layers of DRAM with a very wide data path, used by AI chips.') },
        { term: b('CoWoS', 'CoWoS'), note: b('把運算晶片和 HBM 並排放在中介層上，再接到基板。', 'Places the processor and HBM side by side on an interposer, then on a substrate.') },
      ] },
    ],
    see: { href: '/reports/#benchmark-overview', label: b('半導體供應鏈研究圖', 'The semiconductor supply chain map'), look: b('挑一家公司，看它的上游是誰、下游是誰，再打開它的年報主張核對原文。', 'Pick a company. See who supplies it and who buys from it, then open its annual report claims and check the original.') },
    check: { ask: b('晶圓廠宣布要蓋新廠，通常誰最先接到訂單？', 'A foundry announces a new fab. Who usually gets orders first?'), answers: [
      { ...b('封裝與測試公司', 'Packaging and test companies'), why: b('要等新廠做出晶圓之後，才輪到封測。', 'They come in only after the new fab has produced wafers.') },
      { ...b('廠務與設備公司', 'Facility and equipment companies'), ok: true, why: b('對。先有廠房和機台，才有產能。', 'Right. There is no capacity before the building and the machines.') },
      { ...b('賣手機的品牌公司', 'Phone brands'), why: b('品牌公司是晶片的買家，不會因為蓋廠接到訂單。', 'They buy chips; a new fab brings them no orders.') },
    ] },
    source: { name: b('ASML：晶片是怎麼做的', 'ASML: all about microchips'), url: 'https://www.asml.com/en/technology/all-about-microchips' },
  },
  {
    id: 'supply-demand',
    question: b('價格上漲，是需求變強還是供給變少？', 'Did the price rise because demand grew or supply shrank?'),
    points: [
      b('價格和數量要一起看。價格漲、賣出的數量也增加，多半是需求變強。', 'Read price and quantity together. If both rise, demand has most likely grown.'),
      b('價格漲、數量卻減少，多半是供給變少，例如減產或缺料。', 'If the price rises but the quantity falls, supply has most likely shrunk, for example after production cuts or shortages.'),
      b('價格彈性是「價格變動 1%，需求量變動多少」。必需品和找不到替代品的東西，彈性比較小。', 'Price elasticity is how much demand changes when the price changes by 1%. It is low for necessities and for things without a substitute.'),
      b('彈性小的產品漲價，客人不太會跑掉，營收會增加。', 'When elasticity is low, a price rise drives few customers away, so revenue goes up.'),
    ],
    trap: b('報價上漲不代表需求一定很好。先查是不是廠商一起減產。', 'A higher quote does not prove strong demand. First check whether producers cut output.'),
    see: { href: '/reports/?q=%E8%A8%98%E6%86%B6%E9%AB%94', label: b('研究報告', 'Research reports'), look: b('連結會直接搜尋「記憶體」。看報告說漲價的原因是需求增加，還是供給減少。', 'The link searches for memory chips. See whether the reports explain higher prices by demand or by supply.') },
    check: { ask: b('記憶體價格上漲，出貨量也增加，較可能的原因是？', 'Memory prices rise and shipments rise too. What is the likelier reason?'), answers: [
      { ...b('需求變強', 'Demand grew'), ok: true, why: b('對。大家願意用更高的價格買更多。', 'Right. Buyers want more even at a higher price.') },
      { ...b('廠商減產', 'Producers cut output'), why: b('減產會讓價格上漲，但出貨量通常會減少。', 'Cuts raise the price, but shipments usually fall.') },
      { ...b('需求變弱', 'Demand weakened'), why: b('需求變弱時，價格和數量通常一起下降。', 'When demand weakens, price and quantity usually fall together.') },
    ] },
    source: { name: b('OpenStax 經濟學：需求與供給', 'OpenStax Economics: demand and supply'), url: 'https://openstax.org/books/principles-economics-3e/pages/3-introduction-to-demand-and-supply' },
  },
  {
    id: 'firm',
    question: b('營收創新高，公司就一定賺更多嗎？', 'Does record revenue mean a company earns more?'),
    points: [
      b('營收減掉產品的成本是毛利，再減掉薪資、研發和行銷費用是營業利益。', 'Revenue minus the cost of the product is gross profit. Take away salaries, research and marketing, and you have operating income.'),
      b('毛利率是毛利除以營收，反映產品有多值錢、成本控制得好不好。', 'Gross margin is gross profit divided by revenue. It shows how valuable the product is and how well costs are held.'),
      b('獲利不等於收到現金。看營業現金流，才知道錢有沒有真的進來。', 'Profit is not cash. Operating cash flow shows whether the money really came in.'),
      b('存貨增加得比營收快，要多問一句：是備貨，還是賣不掉？', 'If inventory grows faster than revenue, ask one more question: is it preparation, or unsold goods?'),
    ],
    trap: b('營收成長但毛利率下降，可能是降價換來的，賺的錢不一定變多。', 'If revenue grows while gross margin falls, the company may have cut prices, and it may not earn more.'),
    see: { href: '/stocks/?stock=2330', label: b('台積電的個股頁', 'The TSMC page'), look: b('打開基本面，把營收和毛利率放在一起看，方向一樣嗎？', 'Open the fundamentals and read revenue next to gross margin. Do they move the same way?') },
    check: { ask: b('營收 100 億，產品成本 60 億，毛利率是多少？', 'Revenue is 10 billion and the product cost 6 billion. What is the gross margin?'), answers: [
      { ...b('60%', '60%'), why: b('60% 是成本占營收的比例。', '60% is the share of revenue taken by cost.') },
      { ...b('40%', '40%'), ok: true, why: b('對。毛利 40 億，除以營收 100 億。', 'Right. Gross profit is 4 billion out of 10 billion.') },
      { ...b('要先知道研發費用才能算', 'You need the research costs first'), why: b('研發費用影響的是營業利益，毛利率不需要它。', 'Research costs affect operating income, not gross margin.') },
    ] },
    source: { name: b('美國證管會投資人網站：怎麼讀 10-K 年報', 'Investor.gov: how to read a 10-K'), url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/how-read' },
  },
  {
    id: 'industry',
    question: b('同一個產業，怎麼看出誰比較強？', 'In one industry, how do you see who is stronger?'),
    points: [
      b('先確定是同一種生意。只有做類似產品、賣給類似客戶的公司，數字才能放在一起比。', 'First make sure they run the same kind of business. Figures compare only when products and customers are alike.'),
      b('看三件事：營收成長得比同業快嗎、毛利率比同業高嗎、存貨有沒有堆起來。', 'Look at three things: does revenue grow faster than its peers, is gross margin higher, and is inventory piling up?'),
      b('供應商少、客戶多的公司，比較有能力決定價格；客戶集中在一兩家的公司，價格常由客戶決定。', 'A company with many customers and few rivals can set its price. One that depends on one or two customers often cannot.'),
      b('龍頭公司的展望，常常先說出整個產業接下來的方向。', 'What the leading company expects often tells you first where the whole industry is going.'),
    ],
    trap: b('不要跨產業比毛利率。軟體公司 70% 很普通，電子組裝廠 5% 也可能是正常水準。', 'Do not compare gross margin across industries. 70% is ordinary for software, and 5% can be normal for an electronics assembler.'),
    see: { href: '/tools/peers', label: b('同業比較', 'Industry comparison'), look: b('選一個產業，先看誰的營收成長最快，再看它的毛利率是不是也高。', 'Choose an industry. Find the fastest revenue growth, then see whether that company also has a high gross margin.') },
    check: { ask: b('哪一種比較最有意義？', 'Which comparison makes the most sense?'), answers: [
      { ...b('IC 設計公司和電子組裝廠比毛利率', 'Gross margin of a chip designer and an electronics assembler'), why: b('生意模式不同，毛利率本來就差很多。', 'They run different businesses, so their margins differ by nature.') },
      { ...b('兩家伺服器組裝廠比營收成長和毛利率', 'Revenue growth and gross margin of two server assemblers'), ok: true, why: b('對。產品和客戶相近，差別才看得出誰做得好。', 'Right. With similar products and customers, the difference shows who does better.') },
      { ...b('兩家公司比股價高低', 'The share prices of two companies'), why: b('股價高低和發行股數有關，不能直接比。', 'A share price depends on how many shares exist, so it cannot be compared directly.') },
    ] },
    source: { name: b('OpenStax 經濟學：壟斷性競爭與寡占', 'OpenStax Economics: monopolistic competition and oligopoly'), url: 'https://openstax.org/books/principles-economics-3e/pages/10-introduction-to-monopolistic-competition-and-oligopoly' },
  },
  {
    id: 'inheritance',
    question: b('同一行程式，為什麼會做出不同的事？', 'Why can one line of code do different things?'),
    points: [
      b('繼承讓子類別沿用父類別的欄位和方法，適合「B 是一種 A」的關係。', 'Inheritance lets a subclass reuse the fields and methods of its parent. It fits when “B is a kind of A”.'),
      b('子類別可以覆寫（override）父類別的方法，換成自己的做法。', 'A subclass can override a method of its parent and do it in its own way.'),
      b('多型是指：變數的型別是父類別，實際執行的是物件自己的方法，而且執行時才決定。', 'Polymorphism means the variable has the parent type, but the method of the actual object runs. That is decided at run time.'),
      b('關係如果是「A 裡面有一個 B」，用組合比繼承好，改動時互相影響比較小。', 'If the relation is “A has a B”, use composition instead. Changes then affect each other less.'),
    ],
    code: 'class Animal { String speak() { return "..."; } }\nclass Dog extends Animal { @Override String speak() { return "Woof"; } }\n\nAnimal a = new Dog();\na.speak();',
    trap: b('覆寫（override）和多載（overload）不同。多載只是同名、參數不同的另一個方法，編譯時就決定了。', 'Overriding is not overloading. An overload is another method with the same name and different parameters, chosen at compile time.'),
    see: { href: '/work/abstract-class-interface', label: b('文章：Java 繼承、多型、抽象類別與介面', 'Article: inheritance, polymorphism, abstract classes and interfaces in Java'), look: b('找出文章裡被覆寫的方法，說說看執行的是哪一個類別的版本。', 'Find an overridden method in the article and say which class’s version runs.') },
    check: { ask: b('上面的 a.speak() 會回傳什麼？', 'What does a.speak() above return?'), answers: [
      { ...b('"..."', '"..."'), why: b('變數型別是 Animal，但物件是 Dog，執行的是 Dog 的方法。', 'The variable has the type Animal, but the object is a Dog, so Dog’s method runs.') },
      { ...b('"Woof"', '"Woof"'), ok: true, why: b('對。執行哪個方法，看的是物件，不是變數的型別。', 'Right. The object decides which method runs, not the type of the variable.') },
      { ...b('編譯錯誤', 'A compile error'), why: b('Dog 是一種 Animal，可以放進 Animal 變數。', 'A Dog is an Animal, so it can be stored in an Animal variable.') },
    ] },
    source: { name: b('Oracle Java 教學：繼承', 'Oracle Java tutorials: inheritance'), url: 'https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html' },
  },
  {
    id: 'abstraction',
    question: b('抽象類別和介面，該選哪一個？', 'Abstract class or interface: which one?'),
    points: [
      b('介面說明「能做什麼」，一個類別可以實作很多個介面。', 'An interface says what something can do. A class can implement many of them.'),
      b('抽象類別是「做到一半的類別」，可以有欄位、建構子和共用的程式，但一個類別只能繼承一個。', 'An abstract class is a half-finished class. It can hold fields, constructors and shared code, but a class can extend only one.'),
      b('兩個都不能直接用 new 建立物件。', 'Neither can be created directly with new.'),
      b('Java 8 之後，介面也能用 default 方法提供做法，但還是不能存放每個物件自己的狀態。', 'Since Java 8 an interface can offer behavior through default methods, but it still cannot hold the state of each object.'),
    ],
    trap: b('不要因為想少打幾行共用程式就選抽象類別。先問：它們真的是同一種東西嗎？', 'Do not choose an abstract class only to save a few shared lines. First ask whether the classes really are the same kind of thing.'),
    see: { href: '/work/abstract-class-interface', label: b('文章：Java 繼承、多型、抽象類別與介面', 'Article: inheritance, polymorphism, abstract classes and interfaces in Java'), look: b('看文章裡的例子，想想如果換成另一種寫法，會多出什麼限制。', 'Read the example and think about what would become impossible if it used the other form.') },
    check: { ask: b('鳥和飛機都要能「飛」，但不是同一種東西，用哪個比較好？', 'A bird and an airplane must both fly but are not the same kind of thing. Which fits better?'), answers: [
      { ...b('介面 Flyable', 'An interface, Flyable'), ok: true, why: b('對。它們只共用一種能力，不共用身分。', 'Right. They share an ability, not an identity.') },
      { ...b('抽象類別 FlyingThing', 'An abstract class, FlyingThing'), why: b('可以運作，但會用掉唯一一次繼承的機會，鳥就不能再繼承 Animal。', 'It works, but it uses up the only parent a class can have, so Bird could no longer extend Animal.') },
      { ...b('把程式各寫一次', 'Write the code twice'), why: b('呼叫的人就沒辦法用同一種方式對待它們。', 'Callers could then not treat the two in the same way.') },
    ] },
    source: { name: b('Oracle Java 教學：抽象方法與類別', 'Oracle Java tutorials: abstract methods and classes'), url: 'https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html' },
  },
  {
    id: 'solid',
    question: b('怎麼寫，之後才好改？', 'How do you write code that is easy to change?'),
    points: [
      b('S 單一職責：一個類別只有一個被修改的理由。', 'S, single responsibility: a class has one reason to change.'),
      b('O 開放封閉：加新功能時新增程式，盡量不改已經能用的程式。', 'O, open/closed: add a feature with new code and leave working code alone where you can.'),
      b('L 里氏替換：用子類別取代父類別，程式仍然正確。', 'L, Liskov substitution: a subclass can stand in for its parent and the program stays correct.'),
      b('I 介面隔離：不要逼別人實作用不到的方法。D 依賴反轉：依賴介面，不要直接依賴具體的類別。', 'I, interface segregation: do not force methods on someone who does not need them. D, dependency inversion: depend on an interface, not on a concrete class.'),
    ],
    trap: b('依賴反轉（DIP）是原則，依賴注入（DI）是做法。用了 Spring 注入，但型別還是具體類別，就還沒有反轉。', 'Dependency inversion is a principle; dependency injection is a technique. If Spring injects a concrete class, nothing has been inverted yet.'),
    see: { href: '/work/dip', label: b('文章：SOLID、依賴注入與依賴反轉', 'Article: SOLID, dependency injection and dependency inversion'), look: b('找出範例裡「換掉一個實作，其他程式不用改」的地方。', 'Find the place where one implementation can be replaced and nothing else has to change.') },
    check: { ask: b('一個類別同時計算折扣又寄出通知信，最先違反哪一個原則？', 'One class works out discounts and also sends notification mail. Which principle does it break first?'), answers: [
      { ...b('單一職責', 'Single responsibility'), ok: true, why: b('對。折扣規則和寄信方式是兩個不同的修改理由。', 'Right. Discount rules and mail are two separate reasons to change.') },
      { ...b('里氏替換', 'Liskov substitution'), why: b('這裡沒有用子類別取代父類別。', 'No subclass is standing in for a parent here.') },
      { ...b('沒有違反，功能正常就好', 'None, as long as it works'), why: b('現在能用，但改信件格式時，會動到算錢的程式。', 'It works today, but changing the mail format would touch the code that handles money.') },
    ] },
    source: { name: b('Oracle Java 教學：介面', 'Oracle Java tutorials: interfaces'), url: 'https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html' },
  },
  {
    id: 'java-access',
    question: b('誰可以用這個欄位或方法？', 'Who may use this field or method?'),
    points: [
      b('private：只有同一個類別裡可以用。', 'private: only inside the same class.'),
      b('不寫修飾詞：同一個套件（package）裡都可以用。', 'No modifier: anywhere in the same package.'),
      b('protected：同一個套件，加上其他套件的子類別。', 'protected: the same package, plus subclasses in other packages.'),
      b('public：任何地方都可以用。', 'public: from anywhere.'),
    ],
    trap: b('先從 private 開始，需要時再放寬。放寬很容易，之後要收回就會弄壞別人的程式。', 'Start with private and open it when needed. Opening is easy; taking it back breaks other people’s code.'),
    see: { href: '/work/java-static', label: b('文章：Java static、final 與存取修飾詞', 'Article: static, final and access modifiers in Java'), look: b('看私有建構子的例子，想想它擋住了誰。', 'Look at the private constructor and think about whom it keeps out.') },
    check: { ask: b('沒有寫任何修飾詞的方法，誰可以呼叫？', 'A method has no access modifier. Who can call it?'), answers: [
      { ...b('任何類別', 'Any class'), why: b('那是 public。', 'That would be public.') },
      { ...b('只有同一個類別', 'Only the same class'), why: b('那是 private。', 'That would be private.') },
      { ...b('同一個套件裡的類別', 'Classes in the same package'), ok: true, why: b('對。其他套件的子類別也不行，那要用 protected。', 'Right. Not even subclasses in other packages; those need protected.') },
    ] },
    source: { name: b('Oracle Java 教學：存取權限', 'Oracle Java tutorials: controlling access'), url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/accesscontrol.html' },
  },
];

export const lesson = (id: string): Lesson | undefined => LESSONS.find((one) => one.id === id);
