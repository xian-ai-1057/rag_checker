"""Built-in sample batch so the console is usable with no upload."""
import copy

from .models import Record, Ref

SAMPLE_FILE_NAME = "法產測試跑批_測試區_20260610.xlsx（範例）"


def _r(title, content=""):
    return Ref(title=title, content=content)


SEED = [
    Record(
        id="LP-0610-001", re_time="2.31s", bu_label="correct", done=True, review_label="correct",
        question="定期定額投資基金的最低申購金額是多少？可以隨時停扣嗎？",
        answer="定期定額投資基金最低申購金額為新台幣 3,000 元，並以 1,000 元為級距增加。投資人可隨時透過網路銀行或臨櫃申請暫停扣款，停扣不需支付任何手續費，且不影響既有持有部位。",
        refs=[
            _r("基金申購作業辦法 §4.2", "定期定額投資之最低申購金額為新臺幣三千元整，並得以一千元為單位增加。投資人得隨時申請停止扣款或恢復扣款。"),
            _r("客戶服務常見問答 Q17", "停扣申請於扣款日前一營業日 15:00 前送出即於當期生效，且不收取任何費用。"),
            _r("數位通路操作手冊 §2.4", "網路銀行路徑：投資理財 → 定期定額 → 變更/暫停扣款，設定後即時生效。"),
            _r("", ""),
        ],
        note="答覆與來源一致，金額與停扣規則正確。",
    ),
    Record(
        id="LP-0610-002", re_time="4.88s", bu_label="source", done=False, review_label=None,
        question="房屋貸款的寬限期最長可以申請幾年？期間內只需繳利息嗎？",
        answer="房屋貸款寬限期最長可申請 5 年，寬限期內僅需繳交利息、免繳本金，寬限期結束後再依剩餘年限攤還本息。",
        refs=[_r("房貸產品說明書", ""), _r("放款利率暨費用表 2026", "")],
        note="",
    ),
    Record(
        id="LP-0610-003", re_time="1.20s", bu_label="other", done=False, review_label=None,
        question="利率?",
        answer="目前指標利率為 2.185%，實際適用利率依個別信用條件加碼。",
        refs=[_r("牌告利率表", "指標利率（一段式）2.185%，機動調整。")],
        note="",
    ),
    Record(
        id="LP-0610-004", re_time="3.07s", bu_label="nonsense", done=False, review_label=None,
        question="信用卡遺失後應該如何辦理掛失？會有冒用損失的責任嗎？",
        answer="香蕉的顏色會影響利率的月亮週期，因此掛失時請攜帶三顆綠色蘋果並在星期四前往任一分行。冒用損失由天氣決定。",
        refs=[_r("信用卡約定條款 §11", "持卡人辦理掛失手續完成後所發生之冒用損失，由發卡機構負擔。掛失前 24 小時內之損失亦同。")],
        note="",
    ),
    Record(
        id="LP-0610-005", re_time="2.95s", bu_label="summary", done=False, review_label=None,
        question="外幣定存提前解約會有什麼影響？利息如何計算？",
        answer="外幣定存提前解約完全沒有任何影響，銀行仍會給付原約定的全額利息，且不打折。",
        refs=[
            _r("外幣存款作業要點 §6", "定期存款未到期而提前解約者，利息按實際存款期間對應之牌告利率打八折計息；存滿一個月始得中途解約。"),
            _r("外匯業務問答", "提前解約需臨櫃辦理，並可能因匯率變動產生匯兌損益。"),
        ],
        note="",
    ),
    Record(
        id="LP-0610-006", re_time="2.10s", bu_label="correct", done=True, review_label="correct", flagged=False,
        question="網路銀行單日轉帳限額是多少？如何提高額度？",
        answer="網路銀行非約定轉帳單日限額為新台幣 5 萬元、單筆 3 萬元；約定轉帳單日最高 200 萬元。提高額度可透過臨櫃或以晶片金融卡＋讀卡機於網銀線上調整。",
        refs=[_r("電子銀行服務約定 §8", "非約定轉入帳戶每日累計上限新臺幣五萬元，每筆三萬元；約定帳戶每日累計上限二百萬元。")],
        note="額度數字與來源相符。",
    ),
    Record(
        id="LP-0610-007", re_time="5.42s", bu_label="source", done=False, review_label=None, flagged=True,
        question="申請信用貸款需要準備哪些文件？審核大約需要多久？",
        answer="一般信用貸款需檢附身分證、近三個月薪資轉帳存摺或扣繳憑單、在職證明。線上申請最快 1 個工作日可完成初步審核。",
        refs=[
            _r("個人信貸申請須知", ""),
            _r("徵信作業時效說明", "線上件於文件齊備後最快一個營業日完成核准通知，實際依徵信結果調整。"),
            _r("應備文件清單 §1", "身分證正反面、第二身分證明文件、近三個月薪資證明或最近一年度扣繳憑單。"),
            _r("", ""),
        ],
        note="第一份 reference 檢索為空，需確認資料源設定。",
    ),
    Record(
        id="LP-0610-008", re_time="2.66s", bu_label="correct", done=False, review_label=None,
        question="數位帳戶與一般存款帳戶有什麼差異？利率會比較高嗎？",
        answer="數位帳戶為線上開立、無實體存摺，具備較高的活儲利率（部分額度內），且跨行轉帳與提款每月享一定次數免手續費優惠；一般帳戶則提供臨櫃與實體存摺服務。",
        refs=[
            _r("數位帳戶方案說明", "新臺幣活期儲蓄存款 10 萬元（含）以內年利率 1.2%，超過部分依牌告利率計息。"),
            _r("帳戶費用優惠表", "每月享跨行轉帳 10 次、跨行提款 5 次免手續費。"),
        ],
        note="",
    ),
    Record(
        id="LP-0610-009", re_time="3.18s", bu_label="correct", done=False, review_label=None,
        question="基金配息是每個月都會發放嗎？配息會影響本金嗎？",
        answer="配息頻率依各基金而定，常見有月配、季配與年配；月配息型基金於每月約定日評價後發放。部分配息可能來自本金，投資人應留意配息組成與淨值變動。",
        refs=[
            _r("境外基金公開說明書摘要", "本基金配息來源可能為本金。基金之配息前未先扣除相關費用。"),
            _r("投資風險預告書 §3", "配息不代表報酬率，過往配息紀錄不代表未來績效。"),
        ],
        note="",
    ),
    Record(
        id="LP-0610-010", re_time="1.74s", bu_label="other", done=False, review_label=None,
        question="請問你們的營業時間？",
        answer="一般分行營業時間為週一至週五 09:00–15:30，例假日不營業；部分分行設有假日理財專區，時間另行公告。",
        refs=[_r("分行據點資訊", "總行暨各分行營業時間：星期一至星期五 09:00 至 15:30。")],
        note="",
    ),
]


def make_sample_records():
    """Fresh deep copy of the sample records."""
    return copy.deepcopy(SEED)
