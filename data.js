/**
 * 쉬운 휴대폰 - 누구나 바로 이해하는 순화 일상어 데이터
 * - 쉬운 말 영역에는 '모바일', '문상', '깊콘', '스미싱' 같은 외래어·줄임말을 절대 남기지 않습니다.
 */

const SIMPLE_DATA = {
  // 저장된 연락처 (가족 · 지인)
  savedContacts: [
    { id: "f1", name: "수진", relation: "딸", phone: "010-1234-5678" },
    { id: "f2", name: "민수", relation: "아들", phone: "010-2345-6789" },
    { id: "f3", name: "영희", relation: "지인", phone: "010-5555-7777" }
  ],

  // 가족에게 바로 물어볼 대상
  family: [
    { id: "f1", name: "수진", relation: "딸", phone: "010-1234-5678" },
    { id: "f2", name: "민수", relation: "아들", phone: "010-2345-6789" }
  ],

  scenarios: [
    {
      id: "otp",
      label: "본인인증 문자",
      tag: "맥락 확인",
      tagTone: "safe",
      kind: "sms",
      sender: "1588-0000",
      isSavedContact: false,
      originalTitle: "본인확인 인증번호",
      originalText: "[Web발신] 본인확인 인증번호 [482913]를 입력해 주세요. 타인에게 절대 알려주지 마세요. (유효시간 3분)",
      needsTrigger: true,
      needsContextCheck: true,
      code: "482913",
      contextQuestion: "방금 은행이나 화면에서 직접 누르셨나요?",
      contextYes: {
        status: "safe",
        statusText: "돈 안 나가요",
        easyText: "본인 확인만 하는 문자예요.\n아래 번호를 빈 칸에 넣으세요.",
        easyTip: "남이 전화로 물어보면 알려주지 마세요."
      },
      contextNo: {
        status: "caution",
        statusText: "조심하세요",
        easyText: "다른 사람이 시도 중일 수 있어요.\n이 번호는 절대 알려주지 마세요.",
        easyTip: "그냥 무시하고 닫으셔도 됩니다."
      },
      buttons: []
    },
    {
      id: "unsaved-scam",
      label: "모르는 번호 · 상품권/급한 돈",
      tag: "조심하세요",
      tagTone: "caution",
      kind: "sms",
      sender: "010-9876-5432",
      isSavedContact: false,
      originalTitle: "저장 안 된 번호",
      originalText: "엄마 나 폰 액정 깨져서 친구 폰이야. 급전 필요해서 문상 사서 카톡으로 보내줘. 계좌로 돌려줄게.",
      needsTrigger: true,
      status: "caution",
      statusText: "조심하세요",
      easyText: "모르는 번호라 사기일 수 있어요.\n돈이나 상품권은 보내지 마세요.",
      easyTip: "원래 자녀 번호로 직접 전화해 보세요.",
      guardText: "잠깐만요! 모르는 번호로 돈이나\n상품권을 요구하면 사기일 수 있어요.",
      buttons: []
    },
    {
      id: "saved-gift",
      label: "저장된 딸 · 깊콘 선물",
      tag: "말 바꾸기",
      tagTone: "safe",
      kind: "sms",
      sender: "딸 수진",
      isSavedContact: true,
      originalTitle: "딸 수진 (저장됨)",
      originalText: "엄마 생신 축하드려요! 커피 깊콘 하나 보냈어요. 맛있게 드세요.",
      needsTrigger: true,
      status: "safe",
      statusText: "가족 문자",
      easyText: "엄마 생신 축하드려요!\n커피 휴대폰 선물권 하나 보냈어요.\n맛있게 드세요.",
      easyTip: "깊콘 = 휴대폰으로 쓰는 선물권",
      buttons: []
    },
    {
      id: "captcha",
      label: "보안문자",
      tag: "돈 안 나가요",
      tagTone: "safe",
      kind: "dialog",
      sender: "인터넷",
      isSavedContact: false,
      originalTitle: "보안문자 (자동입력 방지)",
      originalText: "로봇이 아닙니다. 신호등이 있는 칸을 모두 선택한 뒤 확인을 눌러주세요.",
      needsTrigger: true,
      status: "safe",
      statusText: "돈 안 나가요",
      easyText: "사람이 맞는지 확인하는 문제예요.\n신호등 그림만 골라 누르세요.",
      easyTip: "틀려도 다시 누르면 됩니다.",
      buttons: [{ label: "확인", role: "safe" }]
    },
    {
      id: "update",
      label: "앱 업데이트",
      tag: "급하지 않아요",
      tagTone: "calm",
      kind: "dialog",
      sender: "스토어",
      isSavedContact: false,
      originalTitle: "앱 업데이트가 필요합니다",
      originalText: "더 안전한 이용을 위해 최신 버전(v4.2.1)으로 업데이트해 주세요.",
      needsTrigger: true,
      status: "calm",
      statusText: "급하지 않아요",
      easyText: "휴대폰 기능을 새로 고치는 안내예요.\n지금 안 하셔도 잘 됩니다.",
      easyTip: "바쁘시면 [나중에]를 누르세요.",
      buttons: [
        { label: "나중에", role: "safe" },
        { label: "업데이트", role: "normal" }
      ]
    },
    {
      id: "unknown",
      label: "출처 불명 앱 경고",
      tag: "조심하세요",
      tagTone: "caution",
      kind: "dialog",
      sender: "보안 경고",
      isSavedContact: false,
      originalTitle: "출처를 알 수 없는 앱",
      originalText: "이 앱을 설치하면 기기 및 개인 데이터가 위험해질 수 있습니다. 무시하고 설치하시겠습니까?",
      needsTrigger: true,
      status: "caution",
      statusText: "조심하세요",
      easyText: "위험할 수 있는 기능이에요.\n[설치] 말고 [취소]를 누르세요.",
      easyTip: "모르면 가족에게 먼저 물어보세요.",
      guardText: "잠깐만요! [설치]는 위험할 수 있어요.\n[취소]로 안전하게 닫을까요?",
      buttons: [
        { label: "취소", role: "safe" },
        { label: "무시하고 설치", role: "danger" }
      ]
    },
    {
      id: "smishing",
      label: "택배 사칭 문자",
      tag: "조심하세요",
      tagTone: "caution",
      kind: "sms",
      sender: "00700-1234",
      isSavedContact: false,
      originalTitle: "[국외발신] 배송 보류",
      originalText: "[국외발신] 택배 주소지 불일치로 배송이 보류되었습니다. 확인: check-post.kr",
      link: "check-post.kr",
      needsTrigger: true,
      status: "caution",
      statusText: "조심하세요",
      easyText: "가짜 문자일 수 있어요.\n파란 주소는 절대 누르지 마세요.",
      easyTip: "모르면 가족에게 먼저 보여주세요.",
      guardText: "잠깐만요! 파란 주소는 위험할 수 있어요.\n누르지 말고 닫을까요?",
      buttons: []
    },
    {
      id: "normal-sms",
      label: "평범한 일상 문자",
      tag: "방해 안 함",
      tagTone: "quiet",
      kind: "sms",
      sender: "딸 수진",
      isSavedContact: true,
      originalTitle: "딸 수진 (저장됨)",
      originalText: "엄마 오늘 저녁 6시에 갈게요. 택배는 문 앞에 뒀어요!",
      needsTrigger: false,
      quietReason: "쉬운 말이라 따로 풀지 않았어요.",
      status: "safe",
      statusText: "돈 안 나가요",
      easyText: "딸이 저녁 6시에 온다는 문자예요.",
      easyTip: "편하게 답장하셔도 됩니다.",
      buttons: []
    }
  ],

  // 1) 어려운 디지털 말 (풀어쓸 필요가 있는 말)
  hardDigitalTerms: [
    "본인인증", "본인확인", "인증번호", "otp", "인증코드", "확인번호", "유효시간",
    "보안문자", "자동입력", "로봇이아닙니다", "캡차",
    "업데이트", "최신버전", "새버전", "업그레이드",
    "출처를알수없는", "출처불명", "무시하고설치", "보안경고", "악성",
    "저장공간", "캐시", "용량부족", "임시파일", "권한", "세션", "토큰", "인증서"
  ],

  // 2) 사칭 · 금전 · 대화창 유도 말 (탐지용)
  scamCueTerms: [
    "문상", "문화상품", "상품권", "깊콘", "깊티", "기프티콘", "기프트카드", "핀번호",
    "급전", "급하게", "급해서", "계좌로", "계좌번호", "계좌좀", "송금", "이체", "입금",
    "카톡으로", "톡으로", "카카오톡으로", "오픈카톡", "텔레그램",
    "신분증", "통장사본", "주민등록", "카드번호", "비밀번호",
    "액정", "폰깨", "폰고장", "친구폰", "새폰", "번호바", "대신송금", "대신이체", "대신보내", "대신사"
  ],

  // 3) 기관 사칭 · 원격 조종 · 외국 발신 말 (탐지용)
  dangerSystemTerms: [
    "국외발신", "원격제어", "원격지원", "팀뷰어", "애니데스크",
    "검찰", "경찰청", "법원출석", "체포", "압수", "대포통장"
  ],

  // 4) 어르신 누구나 바로 이해하는 순화 사전 (외래어·줄임말 제거)
  slangDictionary: [
    { word: "기프티콘", plain: "휴대폰 선물권", note: "기프티콘 = 휴대폰으로 쓰는 선물권" },
    { word: "기프트카드", plain: "선물권", note: "기프트카드 = 돈을 미리 넣어둔 선물권" },
    { word: "깊콘", plain: "휴대폰 선물권", note: "깊콘 = 휴대폰으로 쓰는 선물권" },
    { word: "깊티", plain: "휴대폰 선물권", note: "깊티 = 휴대폰으로 쓰는 선물권" },
    { word: "문상", plain: "책·영화 상품권", note: "문상 = 책·영화·가게에서 쓰는 상품권" },
    { word: "스벅", plain: "커피 가게", note: "스벅 = 큰 커피 가게 이름" },
    { word: "아아", plain: "차가운 커피", note: "아아 = 얼음 넣은 쓴 커피" },
    { word: "배민", plain: "음식 배달 화면", note: "배민 = 휴대폰으로 음식 시키는 곳" },
    { word: "카톡", plain: "대화 창", note: "카톡 = 글 주고받는 화면" },
    { word: "카카오톡", plain: "대화 창", note: "카카오톡 = 글 주고받는 화면" },
    { word: "프사", plain: "얼굴 사진", note: "프사 = 대화 창에 보이는 내 사진" },
    { word: "캡처", plain: "화면 사진", note: "캡처 = 화면을 사진으로 저장하는 것" },
    { word: "캡쳐", plain: "화면 사진", note: "캡쳐 = 화면을 사진으로 저장하는 것" },
    { word: "디엠", plain: "개인 쪽지", note: "디엠 = 단둘이 주고받는 쪽지" },
    { word: "DM", plain: "개인 쪽지", note: "DM = 단둘이 주고받는 쪽지" },
    { word: "모바일", plain: "휴대폰", note: "모바일 = 휴대폰" },
    { word: "링크", plain: "파란 주소", note: "링크 = 누르면 열리는 파란 글씨 주소" },
    { word: "큐알", plain: "네모 그림", note: "큐알 = 사진기로 비추는 네모 그림" },
    { word: "QR", plain: "네모 그림", note: "QR = 사진기로 비추는 네모 그림" },
    { word: "와이파이", plain: "집 무료 연결", note: "와이파이 = 요금 안 드는 집 연결" },
    { word: "이체", plain: "돈 보내기", note: "이체 = 통장에서 돈 보내기" },
    { word: "송금", plain: "돈 보내기", note: "송금 = 통장에서 돈 보내기" },
    { word: "급전", plain: "급한 돈", note: "급전 = 갑자기 필요한 돈" },
    { word: "쿠폰", plain: "할인 교환권", note: "쿠폰 = 싸게 사거나 공짜로 바꾸는 표" },
    { word: "업데이트", plain: "새로 고침", note: "업데이트 = 기능을 새로 고치는 것" }
  ],

  helplineText: "급하면 경찰청 112 · 가짜 문자 신고 118"
};
