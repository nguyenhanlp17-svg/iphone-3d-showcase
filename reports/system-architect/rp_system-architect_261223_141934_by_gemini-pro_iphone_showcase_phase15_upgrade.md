# Specification Report: Apple iPhone 3D Showcase — Phase 1.5 Quality, Realism & Apple HIG Motion Overhaul

## Lane Metadata

- **Lane:** `system-architect` (`Mode 1B — Specification Report Authoring`)
- **Date / Timestamp:** `2026-12-23 14:19:34 (+07:00)`
- **Baseline Commit (`As-Is`):** `5028d0d` (`origin/master`, Phase 1 deployed & verified)
- **Prior Phase 1 Spec:** `reports/system-architect/rp_system-architect_261222_213938_by_gemini-pro_iphone_products_showcase.md` (`aca3eac`)
- **Scope:** Bản đặc tả nâng cấp toàn diện **Phase 1.5** (dựa trên phản hồi trực tiếp của Human Owner khi nghiệm thu web tại `http://localhost:3000` và kiểm tra mã nguồn thực tế `src/`) nhằm đưa sản phẩm đạt chuẩn hoàn hảo để **nộp giảng viên chấm điểm**:
  1. Nâng cấp **Mô hình 3D Ngoại quan 1:1** theo **Cách 1 (Hybrid High-Precision Procedural CAD-Detail + Optional Draco `.glb` Normalization Loader)**.
  2. Nâng cấp **Chế độ Bóc tách (`Teardown`)** thành mô hình cơ khí/điện tử chi tiết (ốc vít, nẹp giữ cáp, dây cáp flex, bo mạch khắc chip & tụ điện, pin in thông số, vòng nam châm MagSafe từng viên rời, khung CNC khoét hốc).
  3. Nâng cấp **Bố cục Apple HIG Layout (Bento + Progressive Disclosure)** và **Motion sang trọng tối giản (`motion` + `lenis` + `gsap`)**.
  4. Biên tập lại **100% Bản dịch Tiếng Việt (`VI`)** chuẩn Apple Việt Nam + sửa dữ liệu lệch (như `iPhone Duo`) + kích hoạt `APPLE_TECH_GLOSSES` & `lineupScrollHint`.
  5. Khắc phục toàn bộ lỗi ẩn vừa soi trong codebase (`Phone` simulator notch đè `TopHeaderBar`, `IDLE_SLEEP` cắt ngang lúc cuộn dài, `CompareStage3D` thiếu đánh thức + thiếu nút Reset/Swap + nền lệch về máy trái + `<option>` ép cứng màu đen).
- **Output Files Created / Modified:**
  - `reports/system-architect/rp_system-architect_261223_141934_by_gemini-pro_iphone_showcase_phase15_upgrade.md`
- **Commit Reference:** Committed on `master` upon report completion (awaiting Owner's explicit command to dispatch to CEO).

---

## First-Principles Verification (`Input -> Output -> Problem Solved`)

1. **What is the Input? (`As-Is @ 5028d0d`)**
   - Mã nguồn thực tế tại `5028d0d` đã có đủ 47 mẫu dữ liệu, 4 view (`Lineup`, `Detail`, `Teardown`, `Compare`), cửa sổ ảo hóa 5–7 máy và `AdaptiveQualityController`, **nhưng** qua kiểm tra trực quan của Owner và rà soát từng file `src/`, tồn tại các khiếm khuyết nghiêm trọng sau:
     - `src/engine3d/chassisBuilder.ts`: Logo mặt lưng chỉ là `CircleGeometry` mờ (`L432`), thiếu lỗ loa/mic, ốc đáy Pentalobe, khay SIM, vạch ăng-ten dọc cạnh, thấu kính camera nhiều tầng phản quang, vật liệu vân titan/kính mờ, và màn hình dùng gradient tròn đơn điệu nên các máy nhìn giả và giống nhau.
     - `src/engine3d/teardownBuilder.ts`: Các tầng ruột chỉ là `BoxGeometry` thô (không có ốc, không nẹp, không cáp flex, không linh kiện SMD/chữ chip trên PCB, không vòng nam châm MagSafe rời, không tem pin, không khung CNC rỗng).
     - `package.json` & `src/components/*`: Thiếu `motion` (Framer Motion) và `lenis`; `ShowcaseClientEntry.tsx` chuyển view cắt bụp; `SpecAccordionPanel.tsx` mở tung cả 5 bảng dài dằng dặc trái chuẩn Apple HIG; `APPLE_TECH_GLOSSES` (`dictionary.ts L3–44`) và `lineupScrollHint` (`L64–65`) được viết sẵn nhưng **không được render ở bất kỳ component nào**.
     - `src/i18n/dictionary.ts` & `src/data/iphones/*`: Bản dịch `VI` sai ngữ cảnh/cụt nghĩa (`'Hành động'`, `'Đêm Huyền'`, `'Kho Lưu Trữ iPhone'`, `'Quay lại Lineup'`, `'Không hỗ trợ'` cho kháng nước, lộ câu note kỹ thuật `'tránh xuyên linh kiện'`); `era-foldable.ts` lệch pin/cảm biến `iPhone Duo`.
     - `src/components/ViewportFrameShell.tsx` (`L188–195`): Pill Dynamic Island ở chế độ giả lập `Phone (390×844)` đè sát lên `TopHeaderBar`.
     - `src/engine3d/LineupStage3D.tsx` (`L474–485`) & `CompareStage3D.tsx`: `IDLE_SLEEP` có thể ngắt frameloop khi cuộn dài chưa snap xong; `CompareStage3D` thiếu `wakeFrameloop()`, thiếu nút `Reset` & `Swap`, nền sân khấu lệch theo máy trái và `<option>` cứng màu `#16171a`.
2. **What is the Required Output? (`Should-Be` Phase 1.5)**
   - Phiên bản nâng cấp hoàn chỉnh **chuẩn đồ án chấm điểm giảng viên**:
     - Mô hình 3D ngoại quan sắc nét từng chi tiết phần cứng đặc trưng 47 đời theo tỷ lệ 1:1 + cổng nạp `.glb` chuẩn Draco tự động quy đổi kích thước mm.
     - Chế độ Teardown 9 tầng cơ khí/điện tử chân thực (ốc vít, nẹp, cáp flex, PCB đa linh kiện khắc tên SoC, pin in thông số, nam châm MagSafe rời, khung CNC rỗng) bung theo nhịp cascade.
     - Giao diện Apple HIG **Sang trọng & Tối giản**: Bento 5 thẻ tóm tắt + Progressive Disclosure 5 nhóm thông số + tooltip giải thích công nghệ Apple + chuyển động `motion` (`AnimatePresence`, `layoutId` spring tabs) + `lenis` + studio shimmer skeleton + gợi ý thao tác tinh tế + sửa dứt điểm lỗi giả lập `Phone`, `Compare`, `IDLE_SLEEP`, và Tiếng Việt 100% chuẩn Apple Việt Nam.
3. **What problem/requirement does it solve?**
   - Xóa sạch cảm giác "thô cứng, giả tạo, sơ sài, dịch sai" của bản Phase 1; nâng tầm trải nghiệm đạt chuẩn thẩm mỹ Apple HIG + Awwwards tối giản để giảng viên đánh giá cao ở cả 3 tiêu chí: **Độ chân thực kỹ thuật 3D**, **Chất lượng UI/UX & Motion**, và **Tính chỉn chu / tối ưu đa thiết bị (kể cả máy yếu)**.

---

## Section 1: Owner Request

### 1.1. Core Objective
Nâng cấp toàn diện bản Phase 1 (`5028d0d`) theo phản hồi nghiệm thu của Thầy để hoàn thiện **Phần Trang Sản Phẩm Điện Thoại iPhone** đạt chuẩn thẩm mỹ tối giản – sang trọng kiểu Apple HIG và chất lượng kỹ thuật hoàn hảo phục vụ **nộp giảng viên chấm điểm**, vẫn giữ nguyên các quyết định nền tảng đã chốt ở Phase 1 (47 model `iPhone 6` → `iPhone Duo`, không lịch sử, không thẻ ảnh vuông dưới, giữ nguyên góc xoay Detail, xoay độc lập Compare, đa thiết bị `A+B`, song ngữ `EN` mặc định / `VI` toggle, Web Audio tinh tế).

### 1.2. Explicit In-Scope (Phase 1.5)
- **Cách 1 — Nâng cấp 3D Ngoại quan 1:1 + Cổng nạp `.glb` thật:**
  - Bộ dựng hình 3D tham số thế hệ mới cho toàn bộ 47 model: bo cong cạnh 2.5D/vát viền chuẩn từng đời, **Logo quả táo khuyết Apple 3D chuẩn vector**, vạch ăng-ten dọc cạnh, khay SIM, 2 ốc Pentalobe + dải lỗ loa/mic khoét đáy, nút gạt/Action Button/Camera Control sắc nét, cụm camera đa lớp thấu kính có ánh phản quang tím-xanh, mặt kính màn hình hiển thị giao diện **iOS Lock Screen độ phân giải cao theo từng kỷ nguyên iOS**, cùng bản đồ nhám/vân xước kim loại (`titan chải`, `thép bóng PVD`, `nhôm anodized`, `kính mờ`).
  - Bổ sung `src/engine3d/glbLoader.ts` hỗ trợ nạp tùy chọn file `.glb` (nén Draco) từ `public/models/<id>.glb` khi `optionalExternalGlbUrl` được khai báo, tự động chuẩn hóa bounding-box về đúng kích thước `dimensions` mm 1:1.
- **Nâng cấp Chế độ Bóc tách (`Teardown Mode`):**
  - Dựng chi tiết từng cụm linh kiện cơ khí & điện tử: ốc vít rời (`Pentalobe` đáy & ốc 3 cạnh giữ nẹp), nẹp thép EMI giữ cáp, dải cáp đồng flex nối màn hình/pin/camera, bo mạch chủ 2 tầng in hoa văn mạch đồng + tụ SMD + NAND + chip SoC khắc tên thật (`Apple A8`..`A20 Pro`) + buồng hơi đồng (trên máy Pro/Duo), pin in rõ chữ dung lượng `mAh / Wh` + tem kéo, vòng nam châm MagSafe từng viên rời xếp vòng tròn, khung sườn CNC khoét hốc bên trong.
  - Chuyển động tách lớp theo **nhịp cascade** (vỏ/ốc/nẹp → màn hình/cảm biến → pin/bo mạch/camera → cuộn sạc/kính lưng) thay vì trượt đều vô hồn.
- **Bố cục Apple HIG & Motion Sang trọng – Tối giản (`motion` + `lenis` + `gsap`):**
  - **Cấm hiệu ứng màu mè rườm rà:** Giữ phong cách tối giản – sang trọng (Luxury Minimalist) chuẩn Apple HIG (`Visual Hierarchy`, `Concentric Border Radius`, `Progressive Disclosure`, `Subtle Luminescence Elevation`).
  - Cài thêm **`motion` (`framer-motion` / `motion/react`)** và **`lenis`**:
    - `AnimatePresence` chuyển cảnh mượt mà giữa `Lineup ↔ Detail ↔ Compare`.
    - Thanh trượt lò xo `layoutId` cho `[Desktop | Tablet | Phone]`, `[EN | VI]`, `[Exterior | Teardown]`.
    - Ở `Lineup`: các máy đứng hai bên hơi nghiêng góc chiều sâu nghệ thuật hơn (`±0.26 rad`) để lộ cạnh viền & cụm camera giúp nhận diện ngay sự khác biệt từng đời; chữ nền watermark có **parallax nhẹ theo chuột**; tên máy `< >` trượt mượt theo hướng cuộn; hiển thị dòng gợi ý thao tác siêu mảnh tinh tế ở góc (tự mờ đi sau tương tác đầu tiên).
    - Ở `Detail (Kiểu A)`: Cột phải bắt đầu bằng **Cụm 5 thẻ Bento Highlights** (Chip, Màn hình, Camera, Pin, Kích thước/Trọng lượng) có ánh sáng viền tinh tế khi hover và con số `tabular-nums`, theo sau là **5 nhóm thông số chi tiết thu gọn thông minh (`Progressive Disclosure`: chỉ mở sẵn nhóm đầu `Thiết kế & Kích thước`, 4 nhóm sau bấm mở mượt bằng `motion`)**, kèm **Tooltip/Popover giải thích công nghệ Apple** dùng `APPLE_TECH_GLOSSES`!
- **Sửa 100% Bản Tiếng Việt (`VI`) & Kiểm chuẩn Dữ liệu 47 máy:**
  - Viết lại toàn bộ `DICTIONARY.vi`, `APPLE_TECH_GLOSSES.vi` và `vi` strings trong `src/data/iphones/*.ts` theo thuật ngữ chuẩn **Apple Store Việt Nam** (tự nhiên, sang trọng, không dịch word-by-word, không lộ ghi chú kỹ thuật lập trình).
  - Chuẩn hóa lại thông số 47 mẫu (bao gồm `iPhone Duo`: pin kép `4,883 mAh`, camera trước `12MP cover + under-display inner`, các số liệu Apple công bố).
- **Sửa 5 Lỗi Kỹ Thuật Đã Soi Trong Codebase:**
  1. `ViewportFrameShell.tsx`: Thêm khoảng đệm an toàn phía trên khi mô phỏng `Phone (390×844)` để pill Dynamic Island không đè vào `TopHeaderBar`.
  2. `LineupStage3D.tsx` & `DetailStage3D.tsx`: Sửa `AdaptiveQualityController.shouldSleepFrameloop()` không bao giờ đưa canvas vào `'demand'` khi đang có hoạt ảnh cuộn/lướt/camera glide hoặc kéo chuột dở dang.
  3. `CompareStage3D.tsx` & `CompareView.tsx`: Thêm `wakeFrameloop()` đầy đủ, thêm nút **`⇄ Swap`** và **`Reset Angles`**, đổi nền sân khấu Compare sang **nền studio trung tính sang trọng** độc lập không bị lệch theo màu máy trái, và sửa thẻ `<option>` theo CSS variable của theme hiện hành.
  4. `ShowcaseClientEntry.tsx` & `DetailSplitView.tsx`: Thay `animate-spin` loading bằng **Apple Studio Shimmer Skeleton**.
  5. Giữ nguyên kiến trúc bảo vệ máy yếu: trên `'low'` GPU tier tắt CSS blur nặng, giảm số segment bo cạnh, bỏ ánh sáng parallax dư thừa và ẩn bớt vi chi tiết tụ/vít nhỏ khi ở mức cực thấp hoặc chỉ dựng khi mở Teardown.

### 1.3. Non-Goals / Out-of-Scope (Phase 1.5)
- **KHÔNG** xây dựng Trang Chủ (Homepage) hay các sản phẩm Apple khác (`Mac`, `iPad`, `Watch`) — giữ nguyên lộ trình sang Phase 2 sau khi Phase 1.5 hoàn tất.
- **KHÔNG** tạo/tải lậu tài sản 3D trả phí hoặc vượt qua cổng đăng nhập/CAPTCHA để cào file `.glb` từ Sketchfab/CGTrader.
- **KHÔNG** thêm hiệu ứng neon/gradient cầu vồng/card bay lơ lửng kiểu "AI Slop" đi ngược phong cách tối giản sang trọng của Apple HIG.

### 1.4. Non-Negotiable Constraints
1. Toàn bộ nâng cấp 3D, Teardown chi tiết và `motion`/`lenis` vẫn phải đạt `60fps` trên máy khỏe và mượt mà không đứng khựng trên máy yếu (`AdaptiveQualityController` + zero-allocation `useFrame`).
2. Giữ nguyên toàn bộ invariants Phase 1: tap-vs-drag `<= 6px`, góc xoay Detail giữ nguyên khi thả tay, 2 máy Compare đứng trên đúng 1 `<Canvas>` tỷ lệ `MM_TO_UNIT = 0.01` xoay độc lập, Teardown ẩn bảng màu & khóa `iPhone Duo` ở `180°`.
3. Toàn bộ UI Tiếng Việt phải sạch 100% chữ tiếng Anh thừa kiểu nửa nạc nửa mỡ (trừ tên riêng sản phẩm & tên công nghệ Apple đã có chú thích ngắn).

---

## Section 2: Agreed Discussion Outcomes

### 2.1. Summary of Architectural Decisions

| Hạng mục | Quyết định đã chốt (Phase 1.5) | Trạng thái |
|---|---|---|
| **Chiến lược 3D (Cách 1)** | Nâng cấp đồ họa tham số lên chuẩn chi tiết 1:1 (Táo SVG 3D, 2.5D edge, ốc Pentalobe, lỗ loa, SIM, ăng-ten, camera đa tầng, iOS Lock Screen) + `glbLoader.ts` nạp tùy chọn `.glb` Draco quy chuẩn mm | `AGREED` |
| **Teardown chi tiết** | 9 tầng cơ khí/điện tử thật: ốc vít rời, nẹp EMI, cáp flex, PCB nhiều linh kiện + tên SoC + buồng hơi, pin in thông số, nam châm MagSafe rời, khung CNC rỗng, bung theo nhịp cascade | `AGREED` |
| **Apple HIG + Motion** | Bổ sung `motion` + `lenis` cùng `gsap`: chuyển view `AnimatePresence`, `layoutId` spring tabs, Bento 5 thẻ nổi bật + Progressive Disclosure (chỉ mở nhóm 1), tooltip `APPLE_TECH_GLOSSES`, gợi ý thao tác tinh tế, Studio Shimmer loading | `AGREED` |
| **Thẩm mỹ** | Sang trọng – Tối giản (Luxury Minimalist): Concentric border radius, viền `1px` + highlight trên, tuyệt đối chống "AI Slop" | `AGREED` |
| **Sửa Tiếng Việt & Data** | Biên tập 100% Tiếng Việt chuẩn Apple Store Việt Nam + kiểm chuẩn lại số liệu 47 mẫu (sửa `iPhone Duo` `4,883 mAh` v.v.) | `AGREED` |
| **Sửa lỗi kỹ thuật ẩn** | Safe-area cho `Phone` simulator, `IDLE_SLEEP` guard khi còn inertia/glide, `Compare` Reset/Swap/Neutral studio & `wakeFrameloop()` | `AGREED` |

### 2.2. Core Invariants & Ownership Boundaries
1. **3D Realism & GLB Normalization Boundary (`src/engine3d/glbLoader.ts`, `appleLogoGeometry.ts`, `iosLockScreenRenderer.ts`, `chassisBuilder.ts`, `teardownBuilder.ts`):**
   - **Invariant:** Dù model được dựng từ procedural builder hay nạp từ `.glb` qua `glbLoader`, nhóm 3D trả về bắt buộc phải có kích thước bounding-box khớp đúng `model.dimensions * MM_TO_UNIT` (sai số `< 0.5%`) để `CompareStage3D` bảo toàn tỷ lệ 1:1 ngoài đời thực.
2. **Motion & Performance Isolation Boundary (`src/components/*`, `src/engine3d/performanceTier.ts`):**
   - **Invariant:** `motion` và `lenis` chỉ chạy ở DOM layer (bên ngoài WebGL `<Canvas>`), tự động tôn trọng `MotionConfig reducedMotion="user"`, và trên `'low'` GPU tier tắt `Lenis` smooth-wheel override + tắt hover border-glow/backdrop-blur nặng để GPU onboard không bị nghẽn compositor.
3. **Frameloop Wake & Sleep Boundary (`LineupStage3D.tsx`, `DetailStage3D.tsx`, `CompareStage3D.tsx`):**
   - **Invariant:** `setFrameloopMode('demand')` **tuyệt đối bị cấm** kích hoạt chừng nào `Math.abs(targetIndex - currentIndex) >= 0.002`, `animGoalActiveRef.current === true`, hoặc `isDragging === true`.
4. **Simulated Phone Safe-Area Boundary (`ViewportFrameShell.tsx`):**
   - **Invariant:** Khi `isSimulated && viewportPreset === 'phone'`, vùng chứa `TopHeaderBar` / nội dung bên trong khung điện thoại phải dành phần đệm trên `pt-[30px]` (scale theo khung) để thanh Dynamic Island giả lập không bao giờ giao cắt với vùng tương tác của `header`.

### 2.3. Trade-offs Evaluated
- **Hybrid CAD-Detail Procedural + Optional Draco `.glb` Slot vs. Pure External 47 `.glb` Files:** Chọn Cách 1 vì nguồn công khai không có sẵn đủ 47 model + 47 bộ ruột ốc vít miễn phí chất lượng đồng nhất. Nâng cấp SVG/extrude/PBR texture + `glbLoader.ts` giúp đạt bước nhảy vọt về độ chân thực ngay lập tức cho đủ 47 máy, đồng thời sẵn sàng thay thế bằng `.glb` thật cho bất kỳ máy nào được bổ sung sau.
- **`motion` + `lenis` + `gsap` vs. Installing All 14 Social-Media Animation Libraries:** Chỉ chọn bộ ba `motion` (DOM spring & layoutId), `lenis` (smooth inertia scroll ở Detail/Compare), `gsap` (timeline/3D camera) vì các thư viện khác trên X (`Manim`, `Remotion`, `Two.js`) phục vụ render video/2D canvas rời, cài vào sẽ phình bundle và dư thừa.

### 2.4. Residual Open Questions
- `None` — Toàn bộ phương án nâng cấp Phase 1.5 đã được Owner chốt duyệt hoàn toàn.

---

## Section 3: Implementation Approach

### 3.1. Updated Tech Stack Delta
- **Added packages:** `motion` (`^12.x`), `lenis` (`^1.x`).
- **Already installed & retained:** `next`, `react`, `react-dom`, `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `zustand`, `lucide-react`, `tailwindcss`, `vitest`, `@playwright/test`.
- **Draco Support:** Sử dụng `DRACOLoader` + `GLTFLoader` từ `three/examples/jsm/loaders/*` với decoder path CDN chuẩn hoặc `public/draco/` cục bộ an toàn offline (khuyến nghị copy decoder WASM vào `public/draco/` từ `node_modules/three/examples/jsm/libs/draco/` để chạy offline 100% khi chấm bài!).

### 3.2. Explicit 4-Part Change Delta (`5028d0d` -> Phase 1.5)

| Hạng mục | Thực trạng (`5028d0d`) | Thay đổi (`Delta`) | Vấn đề được giải quyết |
|---|---|---|---|
| **Added** | Không có loader `.glb`, logo táo là hình tròn, màn hình vẽ gradient trừu tượng, UI thiếu `motion`/`lenis` | Thêm `glbLoader.ts`, `appleLogoGeometry.ts`, `iosLockScreenRenderer.ts`, `TechGlossBadge.tsx`, `StudioShimmer.tsx`, cài `motion` & `lenis`, copy `public/draco/` | Nâng cấp 3D đạt hình khối/logo/màn hình/linh kiện chân thực 1:1; sẵn sàng nạp `.glb` offline; UI chuyển động mượt chuẩn Apple HIG |
| **Removed** | Logo tròn giả (`CircleGeometry`), 5 bảng spec bung sẵn dài thô, câu dịch nửa Anh nửa Việt & lộ note coder, vòng xoay `animate-spin` | Gỡ bỏ placeholder hình tròn logo, gỡ trạng thái mở sẵn toàn bộ 5 nhóm spec, gỡ từ dịch sai/lộ note kỹ thuật, gỡ hard-coded `#16171a` ở `<option>` | Loại bỏ cảm giác "sơ sài, giả tạo, dịch tệ" khi giảng viên trải nghiệm trực tiếp |
| **Modified** | `chassisBuilder.ts`, `duoFoldBuilder.ts`, `teardownBuilder.ts`, `materials.ts`, `LineupStage3D.tsx`, `DetailStage3D.tsx`, `CompareStage3D.tsx`, `ViewportFrameShell.tsx`, `TopHeaderBar.tsx`, `LineupOverlayUI.tsx`, `DetailSplitView.tsx`, `SpecAccordionPanel.tsx`, `CompareView.tsx`, `dictionary.ts`, `era-*.ts` | Nâng cấp chi tiết phần cứng vỏ & ruột 9 tầng cascade; sửa `IDLE_SLEEP` guard; thêm `Phone` top safe-area; thêm `Compare` Swap/Reset/Neutral backdrop; thêm Bento 5 thẻ + Progressive Disclosure + `TechGlossBadge`; biên tập lại 100% tiếng Việt & thông số | Giải quyết triệt để mọi lỗi hiển thị, lỗi khựng chuyển động, lỗi dịch thuật và đáp ứng tiêu chuẩn thẩm mỹ tối giản – sang trọng để chấm điểm |

---

## Section 4: Detailed Implementation Blueprint (Coder-Ready)

### 4.1. Touch-Map (File & Module Ownership)

```text
package.json                                 # ADD: motion (^12.x), lenis (^1.x)
public/draco/                                # ADD: Draco WASM/JS decoder copied from three/examples/jsm/libs/draco/gltf/
public/models/                               # ADD: .gitkeep (drop zone for optional external <modelId>.glb files)
src/
├── app/
│   └── globals.css                          # MODIFY: concentric radius utilities, studio shimmer keyframes, subtle sheen rules
├── data/iphones/
│   ├── era-home-button.ts                   # MODIFY: audit all VI strings to natural Apple VN terms & verify hardware specs
│   ├── era-notch.ts                         # MODIFY: audit all VI strings & verify hardware specs
│   ├── era-dynamic-island.ts                # MODIFY: fix 'Action mode', 'Cinematic 4K HDR', etc. & verify hardware specs
│   ├── era-foldable.ts                      # MODIFY: fix iPhone Duo battery (4,883 mAh), front/inner cameras, natural VI strings
│   └── teardown-templates.ts                # MODIFY: enrich screw/shield/flex/magnet/vapor-chamber bilingual descriptions
├── i18n/
│   └── dictionary.ts                        # MODIFY: rewrite VI strings professionally (Apple VN style); remove dev jargon & mixed-lang labels
├── lib/
│   └── contrastPalette.ts                   # MODIFY: export COMPARE_NEUTRAL_PALETTE shared by ShowcaseClientEntry & CompareStage3D
├── store/
│   └── useShowcaseStore.ts                  # MODIFY: add compareResetNonce, triggerResetCompareAngles(), swapCompareSlots(), hasInteractedLineup, markLineupInteracted()
├── engine3d/
│   ├── appleLogoGeometry.ts                 # ADD: buildAppleLogoMesh() (exact SVG path bitten-apple + leaf extruded geometry)
│   ├── iosLockScreenRenderer.ts             # ADD: renderEraIosLockScreen() (era-specific clock typography, iOS 8..27 lock UI, widgets, subtle oleophobic sheen)
│   ├── glbLoader.ts                         # ADD: loadNormalizedGlbModel() (DRACOLoader + auto scale/center to model.dimensions * MM_TO_UNIT)
│   ├── materials.ts                         # MODIFY: add procedural brushed titanium/anodized micro-grain normal/roughness maps + multi-layer optical lens coat
│   ├── chassisBuilder.ts                    # MODIFY: upgrade 2.5D curved/chamfered glass edges, Apple SVG logo, antenna bands, SIM tray, Pentalobe screws, speaker/mic holes, multi-stage camera barrels, optional GLB slot hook
│   ├── duoFoldBuilder.ts                    # MODIFY: upgrade titanium spine hinge precision teeth, Apple SVG logo, Pentalobe/speaker/mic, iOS 27 dual lock screen
│   ├── teardownBuilder.ts                   # MODIFY: full mechanical overhaul (screws, EMI plates, flex ribbons, traced PCB + etched SoC chip name + SMD caps + vapor chamber, labeled battery mAh/Wh, discrete MagSafe magnet ring, CNC hollow frame, staggered cascade explode math)
│   ├── LineupStage3D.tsx                    # MODIFY: deeper flanking rotation (±0.26 rad), mouse parallax rim/group tilt, IDLE_SLEEP animation-active guard
│   ├── DetailStage3D.tsx                    # MODIFY: IDLE_SLEEP glide guard, smooth camera framing for cascade teardown
│   └── CompareStage3D.tsx                   # MODIFY: add wakeFrameloop(), import COMPARE_NEUTRAL_PALETTE (fixing leftColor mismatch), consume compareResetNonce to smoothly reset both slots
└── components/
    ├── StudioShimmer.tsx                    # ADD: Apple-grade minimal loading shimmer replacing generic animate-spin
    ├── TechGlossBadge.tsx                   # ADD: interactive inline Apple technology gloss popover wired to APPLE_TECH_GLOSSES
    ├── ShowcaseClientEntry.tsx              # MODIFY: MotionConfig reducedMotion="user", AnimatePresence view transitions, neutral Compare palette, StudioShimmer fallback
    ├── ViewportFrameShell.tsx               # MODIFY: Phone simulator safe-area top padding (prevents Dynamic Island pill overlapping TopHeaderBar)
    ├── TopHeaderBar.tsx                     # MODIFY: motion layoutId spring pill tabs for ViewportPreset & Locale, tactile whileTap micro-interaction
    ├── LineupOverlayUI.tsx                  # MODIFY: mouse parallax watermark, directional AnimatePresence readout, bottom strip layoutId pill, render subtle lineupScrollHint/lineupTouchHint fading after interaction
    ├── DetailSplitView.tsx                  # MODIFY: Lenis smooth scroll on right spec container (disabled on low tier), layoutId spring Exterior|Teardown toggle, StudioShimmer fallback
    ├── SpecAccordionPanel.tsx               # MODIFY: 5-card Apple HIG Bento Highlights + concentric radius + mouse sheen + Progressive Disclosure (only 'design' open initially) + TechGlossBadge
    ├── TeardownComponentPanel.tsx           # MODIFY: motion entrance + concentric styling
    └── CompareView.tsx                      # MODIFY: add Swap (⇄) & Reset Angles buttons, theme-aware <select>/<option> styling, TechGlossBadge in comparison rows, neutral studio frame
tests/unit/ & tests/e2e/                     # MODIFY: cover Phase 1.5 contracts (see Section 4.7)
```

---

### 4.2. Contracts, Interfaces & Schemas (Additions & Updates)

#### Updated Store Contract (`src/store/useShowcaseStore.ts`)
```typescript
// Added fields on ShowcaseStoreState:
compareResetNonce: number;
hasInteractedLineup: boolean;

// Added actions:
triggerResetCompareAngles: () => void;
swapCompareSlots: () => void;
markLineupInteracted: () => void;
```
- `swapCompareSlots()` hoán đổi `compareSlots[0]` ↔ `compareSlots[1]` và đồng bộ hoán đổi `transient3DState.compareDuoFoldAngles[0]` ↔ `[1]` + URL query `?left=...&right=...`.
- `triggerResetCompareAngles()` tăng `compareResetNonce` để `CompareStage3D` nội suy `leftRotRef` về `{ x: 0, y: 0.14 }` và `rightRotRef` về `{ x: 0, y: -0.14 }`.

#### `src/engine3d/glbLoader.ts` Contract
```typescript
export interface NormalizedGlbResult {
  group: THREE.Group;
  sourceUrl: string;
}

export async function loadNormalizedGlbModel(
  url: string,
  targetDimensionsMm: IPhoneDimensions
): Promise<NormalizedGlbResult>;

export function mountOptionalGlbIntoContainer(
  model: IPhoneModelSpec,
  containerGroup: THREE.Group,
  onLoaded?: () => void
): () => void; // returns cleanup abort flag for React useEffect
```
- Đo `new THREE.Box3().setFromObject(gltf.scene)`, tính hệ số scale đồng nhất dựa trên `(targetDimensionsMm.heightMm * MM_TO_UNIT) / boxSize.y` (và căn giữa tâm `(0, 0, 0)`), đảm bảo file `.glb` bất kỳ luôn đứng đúng tỷ lệ `1:1` cạnh 46 model khác!
- **Quy tắc chống chớp / bất đồng bộ:** `buildIphoneExteriorGroup()` luôn trả về tức thì mô hình procedural làm nền hiển thị `0ms`; nếu `model.optionalExternalGlbUrl` tồn tại, `mountOptionalGlbIntoContainer()` nạp `.glb` bất đồng bộ ở nền, khi xong mới thay child của `containerGroup` (gắn `containerGroup.userData.isExternalGlb = true` để `updateExteriorColorFinish()` không ghi đè hỏng vật liệu gốc của `.glb`) và gọi `onLoaded()` để `invalidate()` frameloop.

---

### 4.3. Concrete Symbols & Component Upgrades

#### A. 3D Realism Upgrades (`src/engine3d/*`)
1. **`appleLogoGeometry.ts`:**
   - `buildAppleLogoMesh(widthUnits: number, mat: THREE.Material): THREE.Mesh` — dựng hình Táo khuyết + chiếc lá từ tọa độ `THREE.Shape` (bezier curves chuẩn, `ShapeGeometry` hoặc `ExtrudeGeometry` siêu mỏng `0.0012` trên `'medium'/'high'`), bật `polygonOffset` (`polygonOffsetFactor: -1`) và đặt mặt ngoài ở `-depth * 0.5055` để tránh hoàn toàn lỗi nhấp nháy z-fighting trên GPU yếu; thay thế hoàn toàn `CircleGeometry` ở `chassisBuilder.ts L432` và bổ sung logo mặt lưng cho `duoFoldBuilder.ts` (đặt cân đối ở vùng kính lưng không chạm thanh camera).
2. **`iosLockScreenRenderer.ts`:**
   - `renderEraIosLockScreen(ctx: CanvasRenderingContext2D, w: number, h: number, model: IPhoneModelSpec, color: IPhoneColorVariant, screenRole: 'main' | 'outer' | 'inner'): void`:
     - **Kỷ nguyên 6–8 (`order <= 9`):** Nền iOS 8–11 đặc trưng + đồng hồ mảnh `9:41`, ngày thứ, thanh `"Slide to unlock"` / `"Press home to unlock"` mảnh tinh tế.
     - **Kỷ nguyên X–13 (`10 <= order <= 26`):** Nền OLED chiều sâu + chữ `9:41` giữa trên, 2 nút đèn pin / camera tròn mờ ở hai góc dưới, thanh Home Indicator trắng.
     - **Kỷ nguyên 14–18 & Duo (`order >= 27`):** Kiểu chữ đồng hồ đậm hiện đại + thanh widget gọn + nút đèn pin/camera tinh tế (trên `outer` của Duo hiển thị mặt đồng hồ gọn 5.4", trên `inner` 7.6" hiển thị lưới Dock iOS đa nhiệm).
3. **`chassisBuilder.ts` Hardware Micro-Details:**
   - **Đáy máy (`-Y`):** Cổng Lightning/USB-C khoét sâu tối bên trong có lưỡi tiếp xúc đồng/bạc, **2 ốc Pentalobe** mạ đồng màu viền ở 2 bên cổng, và **dải lỗ loa/mic** khoan đều hai bên (bên phải nhiều lỗ hơn bên trái đúng thiết kế Apple).
   - **Cạnh viền (`±X`, `±Y`):** Các vạch ăng-ten phân đoạn đúng màu nhựa đồng điệu trên khung thép/titan (`X` → `18 Pro`, `Duo`), khe **khay SIM + lỗ chọc SIM** trên các mẫu có SIM vật lý (ẩn khay SIM ở các máy eSIM-only hoặc giữ tinh tế theo bản quốc tế có khay SIM).
   - **Cụm Camera (`buildRearCameraAssembly`):** Nâng cấp `addLensUnit` lên **3 lớp đồng tâm**: vành bezel ngoài vát kim loại theo màu máy, lớp thân ống kính đen nhám (`#0c0e12`), và thấu kính trong cùng có lớp phủ **iridescence/specular xanh-tím (`#1a2b4c` / `#281e45`)** tạo chiều sâu quang học khi xoay dưới ánh sáng `Lightformer`.
4. **`teardownBuilder.ts` (9-Layer Mechanical Precision):**
   - `buildTeardownAssemblies(model, budget, color)` nâng cấp tất cả 9 lớp:
     - **Layer 0 (`display-assembly`):** Màn hình kèm cáp bẹ đồng flex phía sau + gioăng keo viền chống nước + tấm tản nhiệt đồng mỏng sau tấm nền OLED.
     - **Layer 1 (`front-sensor-array`):** Cụm TrueDepth (projector điểm, camera IR, loa thoại chữ nhật có lưới kim loại) hoặc Touch ID sapphire + cáp home flex; kèm **nẹp thép giữ cáp + 2–3 con ốc 3 cạnh siêu nhỏ**.
     - **Layer 2 (`battery-cell`):** Vẽ texture mặt trước pin (`CanvasTexture`) ghi rõ dung lượng thật của máy (`model.connectivity.batteryMah`), thông số `Wh`, biểu tượng cảnh báo tái chế tinh tế, dải **keo kéo pin** trắng ở đáy và **cáp đầu nối BMS** bằng đồng.
     - **Layer 3 (`logic-board-soc`):** Bo mạch PCB xanh rêu/đen đặc trưng vẽ texture đường mạch đồng siêu mảnh + tụ điện SMD nổi 3D + lồng chống nhiễu EMI + **con chip Apple Silicon có chữ tên thật** (ví dụ `A18 Pro`, `A20 Pro`) + tấm đồng buồng hơi / graphite (trên các đời có tản nhiệt buồng hơi).
     - **Layer 4 (`rear-camera-module`):** Khối khung nhôm giữ cảm biến 1/2/3 ống kính + cảm biến LiDAR (nếu có) + dải cáp flex 3 đầu cắm vàng.
     - **Layer 5 (`taptic-speaker-module`):** Khối Taptic Engine có ký hiệu khắc laser tinh tế + loa dưới + cụm chân sạc Lightning/USB-C gắn micro.
     - **Layer 6 (`charging-coil-magsafe`):** Cuộn dây đồng tròn xoắn ốc (dùng texture đồng xoắn chi tiết) + **vòng 18 viên nam châm neodymium MagSafe xếp rời** thành vòng tròn + nam châm căn chỉnh dọc (trên máy từ iPhone 12 trở lên).
     - **Layer 7 (`chassis-frame`):** Khung sườn CNC khoét lòng hốc giữa (dùng `Shape.holes` trong `ExtrudeGeometry` để tạo khung sườn rỗng thực sự thay vì khối đặc!) + cụm **2 con ốc Pentalobe đáy** nằm tách nhẹ cùng lớp khung.
     - **Layer 8 (`back-glass-assembly`):** Mặt lưng kính/nhôm kèm logo táo khuyết mặt trong.
   - **Cascade Explode Curve (`applyExplodeProgress`):** Dùng hàm phân rã có độ trễ theo tầng (`clamp((progress - layerStart) / layerSpan, 0, 1)` với mảng hằng số `layerStart`/`layerSpan` cấp phát sẵn, **0 cấp phát object trong `useFrame`**) giúp khi kéo từ `0%` → `100%`, các lớp vỏ & ốc bung trước rồi mới kéo lộ dần bo mạch, pin và nam châm MagSafe.

#### B. Apple HIG Layout & Luxury Minimalist Motion (`src/components/*`)
1. **`ShowcaseClientEntry.tsx` & `TopHeaderBar.tsx`:**
   - Bọc app trong `<MotionConfig reducedMotion="user">`.
   - Sử dụng `<AnimatePresence mode="popLayout">` (hoặc crossfade nhanh `0.16s` không chặn mount view mới bằng `mode="wait"`, kết hợp `StudioShimmer` trên `<Canvas>` mới) để chuyển mượt (`opacity` + subtle `scale 0.985 -> 1`, Apple cubic `[0.22, 1, 0.36, 1]`) giữa `lineup`, `detail`, `compare` mà không làm chậm hay nháy khung WebGL trên máy yếu.
   - Trong `TopHeaderBar.tsx`: Nút `[Desktop | Tablet | Phone]` và `[EN | VI]` dùng `<motion.span layoutId="..." transition={{ type: 'spring', stiffness: 460, damping: 34 }} />` trượt nền pill mượt như thanh tab iOS.
2. **`ViewportFrameShell.tsx` (Sửa lỗi Dynamic Island đè Header):**
   - Trong nhánh `isSimulated && viewportPreset === 'phone'`: Tăng chiều cao phần đệm trên của khung màn hình bên trong (`paddingTop: ${Math.round(32 * scale)}px`) và đặt pill Dynamic Island ở `top: ${Math.round(8 * scale)}px`, đảm bảo khoảng hở sạch hoàn toàn phía trên `TopHeaderBar`!
3. **`LineupStage3D.tsx` & `LineupOverlayUI.tsx`:**
   - Hai máy lân cận hai bên xoay nhẹ `sideYaw = dist < 0 ? 0.28 : -0.28` + chênh lệch độ sâu `z` tinh tế để lộ cụm camera và độ mỏng cạnh viền khi lướt qua 47 máy.
   - Watermark chữ nền phía sau dịch chuyển parallax nhẹ (`±12px`) theo con trỏ chuột trên Desktop (tắt trên `'low'` tier & touch).
   - Cụm `< prev | 01/47 · Name · Year | next >` dùng `AnimatePresence` lướt chữ mượt theo hướng chuyển máy; dải tên sát đáy dùng `layoutId="lineup-strip-active"` làm nổi viên thuốc đang chọn.
   - Render dòng gợi ý `lineupScrollHint` / `lineupTouchHint` siêu mảnh ở góc trên/dưới sân khấu; mọi thao tác lăn chuột (`handleWheel`), vuốt (`handleTouchStart`), kéo xoay máy giữa (`handlePointerDownSlot`) hoặc bấm nút `<` `>` / dải đáy đều gọi `markLineupInteracted()` để dòng gợi ý tự mờ đi êm ái sau tương tác đầu tiên.
4. **`DetailSplitView.tsx` & `SpecAccordionPanel.tsx` (Apple HIG Bento + Progressive Disclosure):**
   - Khởi tạo `Lenis` gắn vào cột `<aside>` cuộn thông số bên phải (tự tắt trên `'low'` GPU tier hoặc `prefers-reduced-motion`).
   - Đầu cột phải là **Bento Summary Grid (5 thẻ):**
     1. **Chip (`Apple Silicon` + tiến trình nm)**
     2. **Màn hình (`size"` + tần số quét + độ sáng)**
     3. **Camera (Cụm chính + zoom quang)**
     4. **Pin & Sạc (`mAh` + thời lượng phát video)**
     5. **Kích thước & Trọng lượng (`H × W × D mm` · `g`)**
     - Áp dụng **Concentric Radius**: container `rounded-2xl (16px)`, `p-3 (12px)` -> phần tử lồng trong `rounded-[4px]` hoặc `rounded-lg` cân đối; viền `1px solid var(--stage-border)` + vệt sáng subtle theo chuột trên Desktop (`medium`/`high` tier).
   - Bên dưới là **5 nhóm thông số chi tiết** với `openGroups = { design: true, display: false, chip: false, camera: false, battery: false }` (Progressive Disclosure chuẩn Apple HIG!) — bấm nhóm nào mở mượt bằng `motion.div`.
   - Component **`TechGlossBadge.tsx`**: Tự động nhận diện các thuật ngữ trong `APPLE_TECH_GLOSSES` (`Dynamic Island`, `ProMotion`, `MagSafe`, `Ceramic Shield`, `Taptic Engine`, `Face ID`, `Touch ID`, `True Tone`, `Action Button`, `Camera Control`) xuất hiện trong thông số để gắn gạch chân chấm mờ tinh tế; khi di chuột hoặc bấm vào sẽ hiện popover giải thích ngắn gọn (đặc biệt hữu ích khi đang xem Tiếng Việt!).
5. **`CompareView.tsx` & `CompareStage3D.tsx`:**
   - Thêm nút **`⇄ Swap` (`Đổi chỗ`)** và nút **`Reset Angles` (`Đặt lại góc`)** ở thanh trên / dưới khung 3D So Sánh.
   - `ShowcaseClientEntry.tsx` và `CompareStage3D.tsx` (`L63` hiện đang tự đọc `leftColor`) **cùng dùng chung `COMPARE_NEUTRAL_PALETTE`** từ `src/lib/contrastPalette.ts` (nền `#121318` tối sâu chuẩn Apple Studio, chữ `#F5F5F7` tương phản >= 15:1) để đồng nhất 100% giữa giao diện DOM ngoài và sàn ánh sáng 3D bên trong, không bị thiên lệch theo màu máy trái hay máy phải.
   - Sửa `<select>` và `<option>` theo màu `--stage-bg` / `--stage-fg` của theme hiện hành (không hard-code `#16171a`).

#### C. Bản dịch Tiếng Việt (`VI`) & Kiểm chuẩn Thông số 47 mẫu
- Biên tập lại toàn bộ `src/i18n/dictionary.ts` & `src/data/iphones/*.ts` theo chuẩn ngôn ngữ Apple Việt Nam:
  - `brandTitle`: `'Bộ Sưu Tập iPhone'` (thay `'Kho Lưu Trữ iPhone'`)
  - `backToLineup`: `'← Danh sách'` (thay `'Quay lại Lineup'`)
  - `lineupFoldedBadge`: `'Gập mở chữ V'` (bỏ số `118°` thô)
  - `teardownFlatLockNotice`: `'Màn hình mở phẳng hoàn toàn để quan sát rõ toàn bộ linh kiện bên trong.'` (bỏ câu dịch lập trình viên `'tránh xuyên linh kiện'`)
  - `waterNone`: `'Không có chuẩn kháng nước'` (thay `'Không hỗ trợ'`)
  - `Action mode` → `'Chế độ Hành động (Action mode)'`
  - `Cinematic 4K HDR` → `'Chế độ Điện ảnh (Cinematic) 4K HDR'`
  - `Night Sky` → `'Xanh Đêm (Night Sky)'`, `Star White` → `'Trắng Ánh Sao (Star White)'` (và giữ nguyên chuẩn tên màu Apple kèm diễn giải tiếng Việt tự nhiên cho toàn bộ 47 mẫu).
- Chuẩn hóa lại thông số `era-foldable.ts` (`iPhone Duo`):
  - `batteryMah`: `'4,883 mAh (pin kép)'`
  - `videoPlaybackHours`: `'Lên đến 44 giờ (màn ngoài) / 31 giờ (màn trong)'`
  - `frontCamera`: `'Camera ngoài 12MP Center Stage + Camera trong ẩn dưới màn hình'`
  - Rà soát lại toàn bộ `era-home-button.ts`, `era-notch.ts`, `era-dynamic-island.ts` đảm bảo thông số kích thước, trọng lượng, chip, camera, cổng sạc khớp 100% thực tế.

---

### 4.4. Invariants & Guardrails (Phase 1.5)

1. **`IDLE_SLEEP` Anti-Freeze Guard:**
   - Trong `AdaptiveQualityController` (`performanceTier.ts`) + `LineupStage3D.tsx` + `DetailStage3D.tsx` + `CompareStage3D.tsx`: truyền callback hoặc cờ `isAnimating()` vào bộ kiểm tra sleep; **tuyệt đối không** chuyển sang `frameloop="demand"` khi `Math.abs(targetIndex - currentIndex) >= 0.002`, khi `animGoalActiveRef.current === true`, hoặc khi đang kéo chuột.
2. **Low-End Hardware Preservation Invariant:**
   - Mọi nâng cấp mới (`motion`, `lenis`, logo táo SVG, lỗ loa, ốc vít, iOS Lock Screen texture) đều kiểm tra `budget.tier`:
     - Trên `'low'`: dùng `ShapeGeometry` phẳng cho táo/ốc thay vì `ExtrudeGeometry`, tắt `Lenis` wheel hijack, tắt cursor-glow trên thẻ Bento, tắt `backdrop-blur`, giữ DPR `[0.85, 1]` và cửa sổ `5` máy (`windowRadius = 2`).
     - Trên `'medium'/'high'`: bật đầy đủ `ExtrudeGeometry` vát cạnh, ánh sáng `Lightformer`, `Lenis` smooth scroll và hover sheen.
3. **1:1 Real-Scale & GLB Normalization Invariant:**
   - Dù model lấy từ procedural builder hay file `.glb` ngoài qua `glbLoader.ts`, kích thước chiều cao cuối cùng trong không gian 3D phải bằng `model.dimensions.heightMm * 0.01` (±0.005).
4. **Phone Simulator Safe-Area Invariant:**
   - Ở chế độ giả lập `Phone`, phần tử tương tác đầu tiên bên trong màn hình (`TopHeaderBar`) luôn nằm hoàn toàn bên dưới vùng pill Dynamic Island (`rect.top >= islandBottom`).

---

### 4.5. Implementation Order & Verification Criteria

#### Ordered Execution Milestones (Phase 1.5)
1. **M1 — Dependencies, Draco & Core Store/i18n Audit:** Cài `motion`, `lenis`; copy Draco decoders vào `public/draco/`; cập nhật `useShowcaseStore.ts` (`swapCompareSlots`, `compareResetNonce`, `hasInteractedLineup`); biên tập lại 100% tiếng Việt trong `dictionary.ts` và rà soát 47 mẫu trong `src/data/iphones/*.ts` (sửa `iPhone Duo`).
2. **M2 — 3D Realism & Mechanical Teardown Overhaul:** Tạo `appleLogoGeometry.ts`, `iosLockScreenRenderer.ts`, `glbLoader.ts`; nâng cấp `materials.ts`, `chassisBuilder.ts`, `duoFoldBuilder.ts`, và viết lại `teardownBuilder.ts` đủ 9 tầng cơ khí chi tiết (ốc vít, nẹp, cáp flex, PCB + chip label + tụ điện + buồng hơi, pin in chữ, nam châm MagSafe rời, khung CNC rỗng, cascade explode).
3. **M3 — Apple HIG UI, Motion & Bugfixes:** Tạo `StudioShimmer.tsx`, `TechGlossBadge.tsx`; nâng cấp `ShowcaseClientEntry.tsx`, `ViewportFrameShell.tsx` (fix `Phone` safe-area), `TopHeaderBar.tsx` (`layoutId` spring), `LineupStage3D.tsx` + `LineupOverlayUI.tsx` (fix `IDLE_SLEEP`, parallax, hint, directional readout), `DetailSplitView.tsx` + `SpecAccordionPanel.tsx` (Bento 5 thẻ + Progressive Disclosure + `Lenis` + `TechGlossBadge`), `CompareStage3D.tsx` + `CompareView.tsx` (fix wake, thêm `Swap` + `Reset`, nền studio trung tính, sửa `<option>`).
4. **M4 — Verification & Clean GitHub Sync:** Chạy đầy đủ unit tests, typecheck, lint, production build, Playwright E2E (kiểm tra cả bounding-box không đè của giả lập `Phone`), kiểm tra trực tiếp trên `http://localhost:3000`, sau đó commit và push bản Phase 1.5 lên `origin/master`.

#### Verification Commands & Acceptance Criteria
- `npm run lint` -> Exit `0`.
- `npx tsc --noEmit` -> Exit `0`.
- `npm test` (`vitest run`) -> Tất cả unit test pass, bổ sung kiểm tra:
  - `buildAppleLogoMesh()` tạo geometry hợp lệ (không rỗng).
  - `buildTeardownAssemblies()` chứa đủ nhóm ốc vít, cáp flex, PCB và vòng nam châm MagSafe.
  - `normalizeGlbToMillimeters()` chuẩn hóa bounding-box khớp đúng `heightMm * MM_TO_UNIT`.
  - `dictionary.vi` không chứa chuỗi cấm/lộ kỹ thuật (`Lineup`, `xuyên linh kiện`, `Hành động`, `Đêm Huyền`, `Kho Lưu Trữ`).
  - `AdaptiveQualityController` không ngủ khi cờ animating đang bật.
- `npm run build` -> Build Next.js production thành công `0` lỗi.
- `npx playwright test` -> Pass toàn bộ luồng trên Desktop (`1440×900`) & Phone (`390×844`) + Simulator `Phone`:
  1. Kiểm tra chế độ giả lập `Phone`: bounding-box của pill Dynamic Island không giao cắt với bounding-box của `TopHeaderBar` (`island.bottom <= headerBtn.top` hoặc không đè nút bấm).
  2. Kiểm tra `DetailSplitView`: hiển thị đủ 5 thẻ Bento Highlights + chỉ mở sẵn nhóm `design` lúc mới vào + click `TechGlossBadge` mở giải thích công nghệ Apple.
  3. Kiểm tra `CompareView`: bấm `Swap` đổi chỗ đúng 2 máy, bấm `Reset` trả góc xoay về chuẩn, không còn `<option>` ép cứng `#16171a`.
  4. Kiểm tra chuyển ngôn ngữ `VI` hiển thị tiếng Việt tự nhiên chuẩn xác trên cả 4 view (`Lineup`, `Detail`, `Teardown`, `Compare`).
