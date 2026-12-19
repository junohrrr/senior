/**
 * 쉬운 휴대폰 - 연락처 기반 · 신종 사기어 반영 알림 도우미
 * 핵심 기준:
 * 1) 저장된 가족·지인 연락처의 문자는 '조심하세요'를 띄우지 않습니다.
 * 2) 저장되지 않은 번호에서 문상·깊콘·급전·계좌로·카톡으로 등이 오면 '조심하세요'를 띄웁니다.
 * 3) 이미 쉬운 일상 문자는 굳이 쉬운 말로 풀지 않고 조용히 둡니다.
 * 4) [괜찮아요]를 실수로 눌러도 '다시 쉬운 말로 보기'로 되돌릴 수 있습니다.
 */

(function () {
  "use strict";

  const FONT_KEY = "senior_simple_font_large";

  const STATUS_ICON = {
    safe: "✓",
    calm: "ℹ",
    caution: "!"
  };

  const state = {
    current: null,
    resolved: null,
    mode: "ask", // quiet | dismissed | ask | context | original | easy | guard | family | sent
    customIsSaved: false,
    toastTimer: null,
    isSpeaking: false,
    codeCopiedTimer: null
  };

  const els = {
    btnFont: document.getElementById("btn-font"),
    fontLabel: document.getElementById("font-label"),
    scenarioButtons: document.getElementById("scenario-buttons"),
    senderUnsaved: document.getElementById("sender-unsaved"),
    senderSaved: document.getElementById("sender-saved"),
    customForm: document.getElementById("custom-form"),
    customInput: document.getElementById("custom-input"),

    statusTime: document.getElementById("status-time"),
    bigClock: document.getElementById("big-clock"),
    idleNote: document.getElementById("idle-note"),

    alertCard: document.getElementById("alert-card"),
    alertSender: document.getElementById("alert-sender"),
    statusPill: document.getElementById("status-pill"),
    statusIcon: document.getElementById("status-icon"),
    statusText: document.getElementById("status-text"),
    btnSpeak: document.getElementById("btn-speak"),
    speakLabel: document.getElementById("speak-label"),
    btnCloseCard: document.getElementById("btn-close-card"),

    originalView: document.getElementById("original-view"),
    origTitle: document.getElementById("orig-title"),
    origText: document.getElementById("orig-text"),
    origButtons: document.getElementById("orig-buttons"),

    easyView: document.getElementById("easy-view"),
    easyText: document.getElementById("easy-text"),
    easyTip: document.getElementById("easy-tip"),
    btnCopyCode: document.getElementById("btn-copy-code"),
    copyCodeLabel: document.getElementById("copy-code-label"),

    quietBar: document.getElementById("quiet-bar"),
    quietText: document.getElementById("quiet-text"),
    dismissedBar: document.getElementById("dismissed-bar"),
    btnReopenAsk: document.getElementById("btn-reopen-ask"),

    askBar: document.getElementById("ask-bar"),
    btnYes: document.getElementById("btn-yes"),
    btnNo: document.getElementById("btn-no"),

    contextBar: document.getElementById("context-bar"),
    contextQuestion: document.getElementById("context-question"),
    btnCtxYes: document.getElementById("btn-ctx-yes"),
    btnCtxNo: document.getElementById("btn-ctx-no"),

    easyActions: document.getElementById("easy-actions"),
    btnToggleOrig: document.getElementById("btn-toggle-orig"),
    btnOpenFamily: document.getElementById("btn-open-family"),

    guardBar: document.getElementById("guard-bar"),
    guardText: document.getElementById("guard-text"),
    btnGuardClose: document.getElementById("btn-guard-close"),
    btnGuardFamily: document.getElementById("btn-guard-family"),

    familyBar: document.getElementById("family-bar"),
    familyButtons: document.getElementById("family-buttons"),
    helplineNote: document.getElementById("helpline-note"),

    sentBar: document.getElementById("sent-bar"),
    sentText: document.getElementById("sent-text"),

    toast: document.getElementById("toast")
  };

  /* --------------------------------------------------
   * 1. 기본 유틸
   * -------------------------------------------------- */
  function updateClock() {
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    els.statusTime.textContent = t;
    els.bigClock.textContent = t;
  }

  function applyFontLarge(isLarge) {
    if (isLarge) {
      document.documentElement.setAttribute("data-font", "large");
      els.btnFont.setAttribute("aria-pressed", "true");
      els.fontLabel.textContent = "보통 크기";
    } else {
      document.documentElement.removeAttribute("data-font");
      els.btnFont.setAttribute("aria-pressed", "false");
      els.fontLabel.textContent = "글자 크게";
    }
    try {
      localStorage.setItem(FONT_KEY, isLarge ? "1" : "0");
    } catch (_) {
      // 무시
    }
  }

  function initFontSize() {
    let isLarge = false;
    try {
      isLarge = localStorage.getItem(FONT_KEY) === "1";
    } catch (_) {
      isLarge = false;
    }
    applyFontLarge(isLarge);
  }

  function showToast(msg) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    els.toast.textContent = msg;
    els.toast.hidden = false;
    state.toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2300);
  }

  async function copySafe(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // 폴백
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function stopSpeak() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    state.isSpeaking = false;
    els.btnSpeak.setAttribute("aria-pressed", "false");
    els.speakLabel.textContent = "듣기";
  }

  function toggleSpeak() {
    if (!state.resolved) return;
    if (!("speechSynthesis" in window)) {
      showToast("이 화면에서는 소리 듣기를 지원하지 않아요.");
      return;
    }
    if (state.isSpeaking) {
      stopSpeak();
      return;
    }

    const r = state.resolved;
    const u = new SpeechSynthesisUtterance(`${r.statusText}. ${r.easyText} ${r.easyTip}`);
    u.lang = "ko-KR";
    u.rate = 0.9;
    u.onend = stopSpeak;
    u.onerror = stopSpeak;

    state.isSpeaking = true;
    els.btnSpeak.setAttribute("aria-pressed", "true");
    els.speakLabel.textContent = "멈춤";
    window.speechSynthesis.speak(u);
  }

  /* --------------------------------------------------
   * 2. 정규화 · 주소/인증번호 추출 · 연락처 기반 분석기
   * -------------------------------------------------- */
  function normalizeText(raw) {
    // 공백 및 끼워 넣은 특수문자 제거 -> "문 상", "깊·콘", "급 전", "계 좌 로" 감지
    return raw.toLowerCase().replace(/[\s·._*\-,/\\]+/g, "");
  }

  function extractUrl(raw) {
    // http 없는 단축·유사 도메인(naver.me/..., check-post.kr 등)까지 감지
    const match = raw.match(
      /https?:\/\/[^\s]+|www\.[^\s]+|\b(?:bit\.ly|han\.gl|me2\.do|naver\.me|t\.co|tinyurl\.com)\/[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:kr|com|net|xyz|top|vip|site|link|shop|click)(?:\/[^\s]*)?/i
    );
    return match ? match[0] : "";
  }

  function extractOtpCode(raw) {
    // 1순위: '인증번호/확인번호/코드/OTP' 바로 뒤의 4~8자리 숫자 ([2026] 같은 연도 오추출 방지)
    const afterLabel = raw.match(/(?:인증번호|확인번호|인증코드|보안코드|otp|번호|코드)[^\d]{0,10}(\d{4,8})/i);
    if (afterLabel) return afterLabel[1];

    // 2순위: 대괄호 안 숫자 중 연도(19xx, 20xx) 제외
    const bracketed = raw.match(/\[(\d{4,8})\]/g) || [];
    for (const b of bracketed) {
      const digits = b.replace(/\D/g, "");
      if (!/^(?:19|20)\d{2}$/.test(digits)) {
        return digits;
      }
    }
    return "";
  }

  function hasAnyTerm(compact, list) {
    return list.some((term) => compact.includes(term));
  }

  function translateSlang(raw) {
    let translated = raw;
    const notes = [];
    const seenPlain = new Set();

    // 긴 단어를 먼저 치환해 부분 겹침 방지
    const sorted = [...SIMPLE_DATA.slangDictionary].sort((a, b) => b.word.length - a.word.length);

    for (const item of sorted) {
      let pattern;
      if (item.word === "아아") {
        // "좋아아" 같은 일반 단어 안의 오탐 방지
        pattern = /(^|[\s,.!?])아아(?=[\s,.!?은는이가을를도만]|$)/g;
      } else {
        const escaped = item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        pattern = new RegExp(escaped, "gi");
      }

      if (pattern.test(translated)) {
        pattern.lastIndex = 0;
        if (item.word === "아아") {
          translated = translated.replace(pattern, `$1${item.plain}`);
        } else {
          translated = translated.replace(pattern, item.plain);
        }
        if (!seenPlain.has(item.plain)) {
          seenPlain.add(item.plain);
          notes.push(item.note);
        }
      }
    }

    // 어색한 중복·조사 자연스럽게 정리 (예: "화면 화면 사진" → "화면 사진", "휴대폰 휴대폰" → "휴대폰")
    translated = translated
      .replace(/화면\s+화면/g, "화면")
      .replace(/휴대폰\s+휴대폰/g, "휴대폰")
      .replace(/커피\s+가게\s+차가운\s+커피/g, "커피 가게에서 마실 차가운 커피")
      .replace(/돈 보내기해/g, "돈 보내");

    return {
      hasSlang: notes.length > 0,
      translated,
      notes: notes.slice(0, 2)
    };
  }

  function analyzeCustom(raw, isSavedContact) {
    const text = raw.trim();
    const compact = normalizeText(text);
    const link = extractUrl(text);
    const code = extractOtpCode(text);

    const hasHardTerm = hasAnyTerm(compact, SIMPLE_DATA.hardDigitalTerms);
    const hasScamCue = hasAnyTerm(compact, SIMPLE_DATA.scamCueTerms);
    const hasDangerSystem = hasAnyTerm(compact, SIMPLE_DATA.dangerSystemTerms);
    const hasMoneyOut = /결제|결재|자동결제|구독|출금|청구/.test(compact);
    const hasOtp = /본인인증|본인확인|인증번호|otp|인증코드|확인번호/.test(compact);

    const senderLabel = isSavedContact ? "딸 수진" : (compact.includes("국외발신") ? "00700" : "저장 안 된 번호");
    const titleLabel = isSavedContact
      ? "딸 수진 (저장됨)"
      : (compact.includes("국외발신") ? "[국외발신] 새 문자" : "저장 안 된 번호");

    const base = {
      id: `custom-${Date.now()}`,
      kind: "sms",
      sender: senderLabel,
      isSavedContact,
      originalTitle: titleLabel,
      originalText: text,
      link,
      code,
      buttons: [],
      guardText: "잠깐만요! 모르는 번호나 주소는\n위험할 수 있어요. 닫을까요?"
    };

    // ---------------------------------------------------------
    // [규칙 A] 저장된 자녀·가족·지인 연락처인 경우:
    // - '조심하세요'는 절대 띄우지 않습니다.
    // - 대신 깊콘·문상·스벅·아아 같은 어려운 줄임말이 있으면 쉬운 말로 바꿀지 물어봅니다.
    // - 이미 쉬운 일상 말이면 굳이 풀지 않고 조용히 둡니다.
    // ---------------------------------------------------------
    if (isSavedContact) {
      const slangResult = translateSlang(text);

      if (!hasHardTerm && !link && !slangResult.hasSlang) {
        return {
          ...base,
          needsTrigger: false,
          quietReason: "쉬운 말이라 따로 풀지 않았어요.",
          status: "safe",
          statusText: "가족 문자",
          easyText: "저장된 가족·지인의 문자예요.",
          easyTip: "편하게 보시면 됩니다."
        };
      }

      if (hasOtp) {
        return {
          ...base,
          needsTrigger: true,
          needsContextCheck: true,
          contextQuestion: "방금 은행이나 화면에서 직접 누르셨나요?",
          contextYes: {
            status: "safe",
            statusText: "돈 안 나가요",
            easyText: code
              ? "본인 확인만 하는 문자예요.\n아래 번호를 빈 칸에 넣으세요."
              : "본인 확인만 하는 문자예요.\n적힌 숫자를 빈 칸에 넣으세요.",
            easyTip: "편하게 입력하셔도 됩니다."
          },
          contextNo: {
            status: "calm",
            statusText: "확인 필요",
            easyText: "직접 안 누르셨다면 먼저 물어보세요.",
            easyTip: "저장된 번호라도 확인하면 안전해요."
          }
        };
      }

      if (/보안문자|로봇이아닙니다|자동입력|캡차/.test(compact)) {
        return {
          ...base,
          needsTrigger: true,
          status: "safe",
          statusText: "돈 안 나가요",
          easyText: "사람이 맞는지 확인하는 문제예요.\n화면에 보이는 그림만 누르세요.",
          easyTip: "틀려도 다시 누르면 됩니다."
        };
      }

      if (/업데이트|최신버전|새버전|업그레이드/.test(compact)) {
        return {
          ...base,
          needsTrigger: true,
          status: "calm",
          statusText: "급하지 않아요",
          easyText: "휴대폰 기능을 새로 고치는 안내예요.\n지금 안 하셔도 잘 됩니다.",
          easyTip: "바쁘시면 나중에 하셔도 돼요."
        };
      }

      // 저장된 가족·지인의 줄임말·신조어 -> 경고 없이 쉬운 말로 변환!
      if (slangResult.hasSlang) {
        return {
          ...base,
          needsTrigger: true,
          status: "safe",
          statusText: "가족 문자",
          easyText: slangResult.translated,
          easyTip: slangResult.notes.join(" · ")
        };
      }

      if (link) {
        return {
          ...base,
          needsTrigger: true,
          status: "calm",
          statusText: "확인 필요",
          easyText: "저장된 분이 보낸 주소예요.\n맞는지 가볍게 확인해 보세요.",
          easyTip: "모르는 내용이면 전화로 물어보세요."
        };
      }

      return {
        ...base,
        needsTrigger: true,
        status: "calm",
        statusText: "급하지 않아요",
        easyText: "어려운 말이 들어 있는 문자예요.\n천천히 확인하셔도 됩니다.",
        easyTip: "궁금하면 가족에게 물어보세요."
      };
    }

    // ---------------------------------------------------------
    // [규칙 B] 저장되지 않은 번호인 경우:
    // ---------------------------------------------------------

    // B-1) 문상·깊콘·급전·계좌로·카톡으로·액정·신분증 등 사칭/금전 유도
    if (hasScamCue) {
      return {
        ...base,
        needsTrigger: true,
        status: "caution",
        statusText: "조심하세요",
        easyText: "모르는 번호라 사기일 수 있어요.\n돈이나 상품권은 보내지 마세요.",
        easyTip: "원래 가족 번호로 직접 전화해 보세요.",
        guardText: "잠깐만요! 모르는 번호로 돈이나\n상품권을 요구하면 사기일 수 있어요."
      };
    }

    // B-2) 국외발신 / 원격제어 / 검찰·경찰 / 스미싱 링크 패턴
    if (
      hasDangerSystem ||
      (link && /택배|배송|우체국|국세청|건강보험|국민연금|지원금|과태료|범칙금|부고|청첩장|결혼|결제|승인|환급|미납/.test(compact))
    ) {
      return {
        ...base,
        needsTrigger: true,
        status: "caution",
        statusText: "조심하세요",
        easyText: "가짜 문자일 수 있어요.\n파란 주소는 절대 누르지 마세요.",
        easyTip: "모르면 가족에게 먼저 보여주세요."
      };
    }

    // B-3) 본인인증 + 결제 충돌 해결: OTP는 결제 키워드가 섞여도 맥락 확인 우선!
    if (hasOtp) {
      return {
        ...base,
        needsTrigger: true,
        needsContextCheck: true,
        contextQuestion: "방금 은행이나 화면에서 직접 누르셨나요?",
        contextYes: {
          status: "safe",
          statusText: "돈 안 나가요",
          easyText: code
            ? "본인 확인만 하는 문자예요.\n아래 번호를 빈 칸에 넣으세요."
            : "본인 확인만 하는 문자예요.\n적힌 숫자를 빈 칸에 넣으세요.",
          easyTip: "남이 전화로 물어보면 알려주지 마세요."
        },
        contextNo: {
          status: "caution",
          statusText: "조심하세요",
          easyText: "다른 사람이 시도 중일 수 있어요.\n이 번호는 절대 알려주지 마세요.",
          easyTip: "그냥 무시하고 닫으셔도 됩니다."
        }
      };
    }

    // B-4) 결제·출금·구독·자동결제 (OTP가 아닌 경우)
    if (hasMoneyOut) {
      return {
        ...base,
        needsTrigger: true,
        status: "caution",
        statusText: "조심하세요",
        easyText: "돈이 나갈 수 있는 문자예요.\n직접 산 게 아니면 누르지 마세요.",
        easyTip: "가족과 함께 확인해 보세요."
      };
    }

    // B-5) 보안문자
    if (/보안문자|로봇이아닙니다|자동입력|캡차/.test(compact)) {
      return {
        ...base,
        needsTrigger: true,
        status: "safe",
        statusText: "돈 안 나가요",
        easyText: "사람이 맞는지 확인하는 문제예요.\n화면에 보이는 그림만 누르세요.",
        easyTip: "틀려도 다시 누르면 됩니다."
      };
    }

    // B-6) 앱 업데이트
    if (/업데이트|최신버전|새버전|업그레이드/.test(compact)) {
      return {
        ...base,
        needsTrigger: true,
        status: "calm",
        statusText: "급하지 않아요",
        easyText: "휴대폰 기능을 새로 고치는 안내예요.\n지금 안 하셔도 잘 됩니다.",
        easyTip: "바쁘시면 나중에 하셔도 돼요."
      };
    }

    // B-7) 저장공간·캐시·권한·인증서 등 기타 디지털 용어
    if (hasHardTerm) {
      return {
        ...base,
        needsTrigger: true,
        status: "calm",
        statusText: "급하지 않아요",
        easyText: "당장 큰일이 나지 않는 알림이에요.\n천천히 확인하셔도 됩니다.",
        easyTip: "헷갈리면 가족에게 물어보세요."
      };
    }

    // B-8) 정체불명 링크만 있는 경우
    if (link) {
      return {
        ...base,
        needsTrigger: true,
        status: "calm",
        statusText: "확인 필요",
        easyText: "누가 보냈는지 모르는 주소예요.\n아는 곳인지 먼저 확인하세요.",
        easyTip: "확실하지 않으면 누르지 않는 게 안전해요."
      };
    }

    // B-9) 이미 쉬운 일상 문자는 굳이 쉬운 말로 안 품!
    return {
      ...base,
      needsTrigger: false,
      quietReason: "쉬운 말이라 따로 풀지 않았어요.",
      status: "safe",
      statusText: "돈 안 나가요",
      easyText: "평범한 문자예요.",
      easyTip: "편하게 보시면 됩니다."
    };
  }

  /* --------------------------------------------------
   * 3. 가족 확인 부탁 짧은 문구 (문자 원문 제외)
   * -------------------------------------------------- */
  function buildFamilyMessage() {
    const statusLabel = state.resolved ? state.resolved.statusText : "";
    if (statusLabel === "조심하세요") {
      return "휴대폰에 조심하라는 문자가 떴는데 한 번만 봐주세요.";
    }
    return "지금 휴대폰에 뜬 화면이 맞는지 한 번만 봐주세요.";
  }

  /* --------------------------------------------------
   * 4. 렌더링 및 상태 전환
   * -------------------------------------------------- */
  function renderScenarioButtons() {
    els.scenarioButtons.innerHTML = "";
    SIMPLE_DATA.scenarios.forEach((sc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scenario-btn${state.current && state.current.id === sc.id ? " active" : ""}`;
      btn.innerHTML = `
        <span>${sc.label}</span>
        <span class="scenario-tag ${sc.tagTone}">${sc.tag}</span>
      `;
      btn.addEventListener("click", () => showAlert(sc));
      els.scenarioButtons.appendChild(btn);
    });
  }

  function renderFamilyButtons() {
    els.familyButtons.innerHTML = "";
    SIMPLE_DATA.family.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "family-choice";
      btn.textContent = `${f.relation} ${f.name}에게`;
      btn.addEventListener("click", async () => {
        await copySafe(buildFamilyMessage());
        els.sentText.textContent = `${f.name}에게 보낼 내용을 준비했어요.\n편히 기다리셔도 됩니다.`;
        setMode("sent");
      });
      els.familyButtons.appendChild(btn);
    });
  }

  function renderOriginalContent(sc) {
    els.origTitle.textContent = sc.originalTitle;
    els.origText.innerHTML = "";

    if (sc.link && sc.originalText.includes(sc.link)) {
      const i = sc.originalText.indexOf(sc.link);
      els.origText.appendChild(document.createTextNode(sc.originalText.slice(0, i)));
      const a = document.createElement("button");
      a.type = "button";
      a.className = "raw-link";
      a.textContent = sc.link;
      a.addEventListener("click", () => {
        els.guardText.textContent = sc.guardText || "잠깐만요! 모르는 주소는 위험할 수 있어요.";
        setMode("guard");
      });
      els.origText.appendChild(a);
      els.origText.appendChild(document.createTextNode(sc.originalText.slice(i + sc.link.length)));
    } else {
      els.origText.textContent = sc.originalText;
    }

    if (sc.buttons && sc.buttons.length > 0) {
      els.origButtons.innerHTML = "";
      sc.buttons.forEach((b) => {
        const ob = document.createElement("button");
        ob.type = "button";
        ob.className = `orig-btn${b.role === "danger" ? " danger" : ""}`;
        ob.textContent = b.label;
        ob.addEventListener("click", () => {
          if (b.role === "danger") {
            els.guardText.textContent = sc.guardText || "잠깐만요! 위험할 수 있어요.";
            setMode("guard");
          } else {
            closeAlert();
            showToast(`[${b.label}]을 눌렀어요.`);
          }
        });
        els.origButtons.appendChild(ob);
      });
      els.origButtons.hidden = false;
    } else {
      els.origButtons.hidden = true;
    }
  }

  function applyResolved(res) {
    state.resolved = res;
    els.easyText.textContent = res.easyText;
    els.easyTip.textContent = res.easyTip;

    const showCopy = Boolean(res.showCodeCopy && state.current && state.current.code);
    els.btnCopyCode.hidden = !showCopy;
    els.btnCopyCode.classList.remove("is-copied");
    if (showCopy) {
      els.copyCodeLabel.textContent = `${state.current.code} 복사하기`;
    }
  }

  function setMode(mode) {
    state.mode = mode;
    const sc = state.current;
    if (!sc) return;

    const isEasyVisual = mode === "easy" || mode === "family" || mode === "sent";
    const status = state.resolved ? state.resolved.status : (sc.status || "calm");
    const statusText = state.resolved ? state.resolved.statusText : (sc.statusText || "");

    els.alertCard.classList.toggle("is-easy", isEasyVisual);
    els.alertCard.setAttribute("data-status", status);

    els.statusPill.hidden = !isEasyVisual;
    els.statusPill.className = `status-pill ${status}`;
    els.statusIcon.textContent = STATUS_ICON[status] || "•";
    els.statusText.textContent = statusText;
    els.btnSpeak.hidden = !isEasyVisual;

    els.originalView.hidden = isEasyVisual;
    els.easyView.hidden = !isEasyVisual;

    els.quietBar.hidden = mode !== "quiet";
    if (mode === "quiet") {
      els.quietText.textContent = sc.quietReason || "쉬운 말이라 따로 풀지 않았어요.";
    }
    els.dismissedBar.hidden = mode !== "dismissed";
    els.askBar.hidden = mode !== "ask";
    els.contextBar.hidden = mode !== "context";
    els.easyActions.hidden = mode !== "easy" && mode !== "original";
    els.guardBar.hidden = mode !== "guard";
    els.familyBar.hidden = mode !== "family";
    els.sentBar.hidden = mode !== "sent";

    if (mode === "easy") {
      els.btnToggleOrig.textContent = "원래 글 보기";
    } else if (mode === "original") {
      els.btnToggleOrig.textContent = "쉬운 말로 보기";
    }

    if (mode === "family") {
      const showHelpline = status === "caution";
      els.helplineNote.textContent = SIMPLE_DATA.helplineText;
      els.helplineNote.hidden = !showHelpline;
    }
  }

  function showAlert(sc) {
    stopSpeak();
    state.current = sc;
    state.resolved = null;
    els.alertSender.textContent = sc.sender;

    renderOriginalContent(sc);
    renderScenarioButtons();

    els.idleNote.hidden = true;
    els.alertCard.hidden = false;

    if (!sc.needsTrigger) {
      setMode("quiet");
      return;
    }

    if (!sc.needsContextCheck) {
      applyResolved({
        status: sc.status,
        statusText: sc.statusText,
        easyText: sc.easyText,
        easyTip: sc.easyTip,
        showCodeCopy: false
      });
    }

    setMode("ask");
  }

  function closeAlert() {
    stopSpeak();
    state.current = null;
    state.resolved = null;
    els.alertCard.hidden = true;
    els.idleNote.hidden = false;
    renderScenarioButtons();
  }

  function setCustomSender(isSaved) {
    state.customIsSaved = isSaved;
    els.senderUnsaved.classList.toggle("active", !isSaved);
    els.senderUnsaved.setAttribute("aria-pressed", !isSaved ? "true" : "false");
    els.senderSaved.classList.toggle("active", isSaved);
    els.senderSaved.setAttribute("aria-pressed", isSaved ? "true" : "false");
  }

  /* --------------------------------------------------
   * 5. 이벤트 연결
   * -------------------------------------------------- */
  function bindEvents() {
    els.btnFont.addEventListener("click", () => {
      const isLarge = document.documentElement.getAttribute("data-font") === "large";
      applyFontLarge(!isLarge);
    });

    els.senderUnsaved.addEventListener("click", () => setCustomSender(false));
    els.senderSaved.addEventListener("click", () => setCustomSender(true));

    els.btnYes.addEventListener("click", () => {
      if (!state.current) return;
      if (state.current.needsContextCheck) {
        els.contextQuestion.textContent = state.current.contextQuestion;
        setMode("context");
      } else {
        setMode("easy");
      }
    });

    els.btnCtxYes.addEventListener("click", () => {
      if (!state.current) return;
      const y = state.current.contextYes;
      applyResolved({ ...y, showCodeCopy: Boolean(state.current.code) });
      setMode("easy");
    });

    els.btnCtxNo.addEventListener("click", () => {
      if (!state.current) return;
      const n = state.current.contextNo;
      applyResolved({ ...n, showCodeCopy: false });
      setMode("easy");
    });

    // [괜찮아요] 눌러도 실수 복구 버튼 제공
    els.btnNo.addEventListener("click", () => {
      setMode("dismissed");
      showToast("그대로 둘게요. 원하시면 아래 버튼으로 다시 보세요.");
    });

    els.btnReopenAsk.addEventListener("click", () => {
      setMode("ask");
    });

    els.btnCopyCode.addEventListener("click", async () => {
      if (!state.current || !state.current.code) return;
      const ok = await copySafe(state.current.code);
      if (ok) {
        els.btnCopyCode.classList.add("is-copied");
        els.copyCodeLabel.textContent = `복사했어요! (${state.current.code})`;
        showToast("번호를 복사했어요. 빈 칸에 붙여넣으세요.");
        if (state.codeCopiedTimer) clearTimeout(state.codeCopiedTimer);
        state.codeCopiedTimer = setTimeout(() => {
          els.btnCopyCode.classList.remove("is-copied");
          els.copyCodeLabel.textContent = `${state.current.code} 복사하기`;
        }, 2600);
      } else {
        showToast(`번호 ${state.current.code}을 기억해 입력해 주세요.`);
      }
    });

    els.btnToggleOrig.addEventListener("click", () => {
      setMode(state.mode === "easy" ? "original" : "easy");
    });

    els.btnOpenFamily.addEventListener("click", () => setMode("family"));
    els.btnGuardFamily.addEventListener("click", () => setMode("family"));
    els.btnGuardClose.addEventListener("click", () => {
      closeAlert();
      showToast("안전하게 닫았어요.");
    });

    els.btnSpeak.addEventListener("click", toggleSpeak);
    els.btnCloseCard.addEventListener("click", closeAlert);

    els.customForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = els.customInput.value.trim();
      if (!text) return;
      showAlert(analyzeCustom(text, state.customIsSaved));
    });
  }

  function init() {
    updateClock();
    setInterval(updateClock, 30000);
    initFontSize();
    setCustomSender(false);
    renderFamilyButtons();
    bindEvents();
    showAlert(SIMPLE_DATA.scenarios[0]);
  }

  init();
})();
