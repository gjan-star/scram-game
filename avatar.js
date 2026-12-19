/* Party Game Hub - Shared Optional Avatar Upload + Touch Cropper */
(() => {
  const AVATAR_KEY = "partyHubAvatar";
  const OUT_SIZE = 96;      // Strict <= 96x96px for safe Supabase Realtime payloads
  const OUT_QUALITY = 0.76; // ~5-12KB compressed dataURL

  function getAvatar() {
    try { return localStorage.getItem(AVATAR_KEY) || ""; } catch (_) { return ""; }
  }
  function setAvatar(dataUrl) {
    try {
      if (dataUrl) localStorage.setItem(AVATAR_KEY, dataUrl);
      else localStorage.removeItem(AVATAR_KEY);
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("partyhub-avatar-changed", { detail: dataUrl || "" }));
  }

  function injectStyles() {
    if (document.getElementById("phAvatarStyles")) return;
    const st = document.createElement("style");
    st.id = "phAvatarStyles";
    st.textContent = `
      .ph-avatar-btn {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 5px 10px; border-radius: 999px;
        border: 1px solid rgba(148,163,184,0.38);
        background: rgba(30,41,59,0.9); color: #e2e8f0;
        font-size: 11.5px; font-weight: 800; cursor: pointer;
        white-space: nowrap; flex-shrink: 0;
      }
      .ph-avatar-thumb {
        width: 22px; height: 22px; border-radius: 50%;
        object-fit: cover; border: 1.5px solid #38bdf8;
        display: inline-block; vertical-align: middle;
      }
      .ph-avatar-circle {
        width: 24px; height: 24px; border-radius: 50%;
        object-fit: cover; display: inline-block; vertical-align: middle;
        border: 1.5px solid rgba(255,255,255,0.65); flex-shrink: 0;
      }
      .ph-crop-modal {
        position: fixed; inset: 0; z-index: 9990;
        display: none; align-items: center; justify-content: center;
        padding: 18px; background: rgba(2,6,23,0.86); backdrop-filter: blur(8px);
        font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
      }
      .ph-crop-modal.show { display: flex; }
      .ph-crop-card {
        width: 100%; max-width: 340px;
        background: #0f172a; border: 1px solid rgba(148,163,184,0.32);
        border-radius: 22px; padding: 18px; text-align: center; color: #f8fafc;
        box-shadow: 0 24px 60px rgba(0,0,0,0.65);
      }
      .ph-crop-title { margin: 0 0 6px; font-size: 17px; font-weight: 900; }
      .ph-crop-sub { margin: 0 0 12px; font-size: 12px; color: #94a3b8; line-height: 1.4; }
      .ph-crop-stage {
        position: relative; width: 220px; height: 220px; margin: 0 auto 12px;
        border-radius: 18px; overflow: hidden;
        background: #020617; border: 1.5px solid rgba(148,163,184,0.35);
        touch-action: none; cursor: grab;
      }
      .ph-crop-stage:active { cursor: grabbing; }
      .ph-crop-stage canvas { width: 220px; height: 220px; display: block; }
      .ph-crop-guide {
        position: absolute; inset: 12px; border-radius: 50%;
        border: 2.5px dashed rgba(255,255,255,0.85);
        box-shadow: 0 0 0 999px rgba(2,6,23,0.48);
        pointer-events: none;
      }
      .ph-crop-slider { width: 100%; accent-color: #38bdf8; margin: 4px 0 12px; }
      .ph-crop-pick-row {
        display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;
      }
      .ph-crop-pick {
        width: 100%; padding: 10px 8px; border-radius: 12px;
        border: 1px dashed rgba(56,189,248,0.6);
        background: rgba(14,165,233,0.14); color: #e0f2fe;
        font-size: 12px; font-weight: 800; cursor: pointer;
      }
      .ph-crop-pick.cam {
        border-color: rgba(250,204,21,0.65);
        background: rgba(250,204,21,0.14); color: #fef08a;
      }
      .ph-crop-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .ph-crop-save {
        padding: 11px 10px; border-radius: 12px; border: 0;
        background: #0ea5e9; color: #082f49; font-size: 13.5px; font-weight: 900; cursor: pointer;
      }
      .ph-crop-save:disabled { opacity: 0.45; cursor: not-allowed; }
      .ph-crop-cancel {
        padding: 11px 10px; border-radius: 12px;
        border: 1px solid rgba(148,163,184,0.35);
        background: rgba(30,41,59,0.9); color: #e2e8f0;
        font-size: 13.5px; font-weight: 800; cursor: pointer;
      }
      .ph-crop-del {
        width: 100%; margin-top: 8px; padding: 9px 10px; border-radius: 10px;
        border: 1px solid rgba(239,68,68,0.4); background: rgba(127,29,29,0.28);
        color: #fca5a5; font-size: 12px; font-weight: 800; cursor: pointer;
      }
      .ph-crop-meta { font-size: 11px; color: #94a3b8; margin-bottom: 8px; }
    `;
    document.head.appendChild(st);
  }

  let modalEl = null;
  let imgObj = null;
  let zoom = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function drawPreview() {
    if (!modalEl) return;
    const cv = modalEl.querySelector("#phCropCanvas");
    const ctx = cv.getContext("2d");
    const S = cv.width;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, S, S);
    if (!imgObj) {
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("사진을 선택해 주세요", S / 2, S / 2);
      return;
    }
    const baseScale = Math.max(S / imgObj.naturalWidth, S / imgObj.naturalHeight);
    const scale = baseScale * zoom;
    const w = imgObj.naturalWidth * scale;
    const h = imgObj.naturalHeight * scale;
    const dx = (S - w) / 2 + offsetX;
    const dy = (S - h) / 2 + offsetY;
    ctx.drawImage(imgObj, dx, dy, w, h);
  }

  function exportCropped() {
    if (!imgObj) return "";
    const out = document.createElement("canvas");
    out.width = OUT_SIZE;
    out.height = OUT_SIZE;
    const ctx = out.getContext("2d");
    const prevS = 220;
    const ratio = OUT_SIZE / prevS;
    const baseScale = Math.max(prevS / imgObj.naturalWidth, prevS / imgObj.naturalHeight);
    const scale = baseScale * zoom * ratio;
    const w = imgObj.naturalWidth * scale;
    const h = imgObj.naturalHeight * scale;
    const dx = (OUT_SIZE - w) / 2 + offsetX * ratio;
    const dy = (OUT_SIZE - h) / 2 + offsetY * ratio;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, OUT_SIZE, OUT_SIZE);
    ctx.drawImage(imgObj, dx, dy, w, h);
    let url = "";
    try { url = out.toDataURL("image/webp", OUT_QUALITY); } catch (_) {}
    if (!url || !url.startsWith("data:image/webp")) {
      url = out.toDataURL("image/jpeg", OUT_QUALITY);
    }
    return url;
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    injectStyles();
    modalEl = document.createElement("div");
    modalEl.className = "ph-crop-modal";
    modalEl.id = "phCropModal";
    modalEl.innerHTML = `
      <div class="ph-crop-card">
        <h3 class="ph-crop-title">📷 증명사진 아바타</h3>
        <p class="ph-crop-sub">드래그로 위치 이동 · 슬라이더로 확대/축소<br/>96×96px 초경량 압축으로 모든 게임에 자동 공유됩니다.</p>
        <input type="file" accept="image/*" capture="user" id="phAvatarCamera" style="display:none;" />
        <input type="file" accept="image/*" id="phAvatarFile" style="display:none;" />
        <div class="ph-crop-pick-row">
          <button type="button" class="ph-crop-pick cam" id="phBtnPickCamera">📸 카메라로 바로 찍기</button>
          <button type="button" class="ph-crop-pick" id="phBtnPickFile">🖼️ 앨범에서 선택</button>
        </div>
        <div class="ph-crop-stage" id="phCropStage">
          <canvas id="phCropCanvas" width="220" height="220"></canvas>
          <div class="ph-crop-guide"></div>
        </div>
        <div class="ph-crop-meta" id="phCropMeta">확대/축소</div>
        <input type="range" class="ph-crop-slider" id="phCropZoom" min="1" max="3.5" step="0.02" value="1" />
        <div class="ph-crop-actions">
          <button type="button" class="ph-crop-save" id="phBtnSaveAvatar" disabled>저장</button>
          <button type="button" class="ph-crop-cancel" id="phBtnCancelAvatar">취소</button>
        </div>
        <button type="button" class="ph-crop-del" id="phBtnDeleteAvatar">🗑️ 사진 삭제 (기본 아이콘으로 복귀)</button>
      </div>
    `;
    document.body.appendChild(modalEl);

    const camInp = modalEl.querySelector("#phAvatarCamera");
    const fileInp = modalEl.querySelector("#phAvatarFile");
    const stage = modalEl.querySelector("#phCropStage");
    const zoomInp = modalEl.querySelector("#phCropZoom");
    const saveBtn = modalEl.querySelector("#phBtnSaveAvatar");
    const delBtn = modalEl.querySelector("#phBtnDeleteAvatar");
    const meta = modalEl.querySelector("#phCropMeta");

    function loadImageFile(inp) {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => {
          imgObj = im; zoom = 1; offsetX = 0; offsetY = 0;
          zoomInp.value = "1"; saveBtn.disabled = false;
          meta.textContent = "드래그해서 얼굴을 원 안에 맞춰 주세요";
          drawPreview();
        };
        im.src = reader.result;
      };
      reader.readAsDataURL(f);
      inp.value = "";
    }

    modalEl.querySelector("#phBtnPickCamera").addEventListener("click", () => camInp.click());
    modalEl.querySelector("#phBtnPickFile").addEventListener("click", () => fileInp.click());
    modalEl.querySelector("#phBtnCancelAvatar").addEventListener("click", closeModal);
    modalEl.addEventListener("click", (e) => { if (e.target === modalEl) closeModal(); });

    camInp.addEventListener("change", () => loadImageFile(camInp));
    fileInp.addEventListener("change", () => loadImageFile(fileInp));

    zoomInp.addEventListener("input", () => {
      zoom = Number(zoomInp.value) || 1;
      drawPreview();
    });

    stage.addEventListener("pointerdown", (e) => {
      if (!imgObj) return;
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      offsetX += e.clientX - lastX;
      offsetY += e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      drawPreview();
    });
    const endDrag = () => { dragging = false; };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    saveBtn.addEventListener("click", () => {
      const dataUrl = exportCropped();
      if (!dataUrl) return;
      setAvatar(dataUrl);
      closeModal();
    });

    delBtn.addEventListener("click", () => {
      imgObj = null; saveBtn.disabled = true;
      setAvatar("");
      closeModal();
    });

    return modalEl;
  }

  function openModal() {
    const m = ensureModal();
    const cur = getAvatar();
    const delBtn = m.querySelector("#phBtnDeleteAvatar");
    const saveBtn = m.querySelector("#phBtnSaveAvatar");
    delBtn.style.display = cur ? "block" : "none";
    if (cur && !imgObj) {
      const im = new Image();
      im.onload = () => { imgObj = im; zoom = 1; offsetX = 0; offsetY = 0; saveBtn.disabled = false; drawPreview(); };
      im.src = cur;
    } else {
      drawPreview();
    }
    m.classList.add("show");
  }

  function closeModal() {
    if (modalEl) modalEl.classList.remove("show");
  }

  function renderButtonContent(btn) {
    const cur = getAvatar();
    if (cur) {
      btn.innerHTML = `<img class="ph-avatar-thumb" src="${cur}" alt="내 사진" /><span>사진 변경</span>`;
    } else {
      btn.innerHTML = `<span>📷 사진 올리기</span>`;
    }
  }

  function mountButton(btn) {
    if (!btn) return;
    injectStyles();
    btn.classList.add("ph-avatar-btn");
    renderButtonContent(btn);
    btn.addEventListener("click", openModal);
    window.addEventListener("partyhub-avatar-changed", () => renderButtonContent(btn));
  }

  window.PartyHubAvatar = {
    KEY: AVATAR_KEY,
    get: getAvatar,
    set: setAvatar,
    open: openModal,
    mountButton
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectStyles);
  } else {
    injectStyles();
  }
})();
