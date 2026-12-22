# Specification Report: Apple iPhone 3D Interactive Products Showcase (Phase 1)

## Lane Metadata

- **Lane:** `system-architect` (`Mode 1B — Specification Report Authoring`)
- **Date / Timestamp:** `2026-12-22 21:39:38 (+07:00)`
- **Scope:** Kiến trúc tổng thể và bản đặc tả kỹ thuật chi tiết (`Coder-Ready Implementation Blueprint`) cho **Phần Trang Sản Phẩm Điện Thoại iPhone** (từ `iPhone 6` đến `iPhone 18 Pro Max` và `iPhone Duo`), bao gồm sân khấu 3D tương tác, trang chi tiết chia đôi màn hình (`Kiểu A`), chế độ bóc tách linh kiện 3D (`Teardown Mode`), tính năng so sánh 2 máy, đa thiết bị (`A+B`), song ngữ (`EN | VI`) và âm thanh phản hồi tinh tế.
- **Output Files Created / Modified:**
  - `reports/system-architect/rp_system-architect_261222_213938_by_gemini-pro_iphone_products_showcase.md`
- **Commit Reference:** Committed on branch upon report completion (single-report artifact commit).

---

## First-Principles Verification (`Input -> Output -> Problem Solved`)

1. **What is the Input? (Đầu vào là gì?)**
   - Workspace hiện tại (`As-Is`) là repository khởi tạo mới hoàn toàn (chỉ có `.gitignore`, `AGENTS.md`, `CLAUDE.md`, chưa có `package.json` hay mã nguồn ứng dụng).
   - Yêu cầu từ Human Owner (Thầy): Xây dựng **riêng Phần Trang Sản Phẩm Điện Thoại iPhone** hoàn chỉnh trước (Homepage và các dòng Apple khác như Mac/iPad/Watch tách sang giai đoạn sau); phủ đủ 100% các model từ **iPhone 6 (2014)** đến **iPhone 18 Pro / 18 Pro Max / iPhone Duo (09–10/2026)**; chưa có sẵn asset `.glb` từ ngoài; lấy cảm hứng sân khấu 3D studio từ *Portfolio Vessel* nhưng bỏ dải thẻ ảnh vuông ở dưới và tái thiết kế nền tối giản, sang trọng đậm chất Apple; song ngữ mặc định Tiếng Anh (`EN`), chuyển đổi Tiếng Việt (`VI`).
2. **What is the Required Output? (Yêu cầu đầu ra là gì?)**
   - Một ứng dụng web 3D WebGL sản xuất hoàn chỉnh, chạy mượt 60fps trên Desktop, Tablet và Phone, gồm 4 phân hệ giao diện chính:
     1. **Sân khấu Chọn Máy 3D (`Lineup Stage`):** Hàng iPhone 3D với màu phổ biến/đặc trưng nhất của từng đời, chữ tên lớn mờ tinh tế sau lưng máy giữa, cụm `< STT/Tổng · Tên đầy đủ · Năm >` đặt **ở bên dưới máy giữa** (tuyệt đối không lặp tên máy giữa ở phía trên đầu máy; 2 máy lân cận ẩn tên mặc định, chỉ hiện nhãn tên nổi khi di chuột vào) kèm tên mờ máy trước/sau hai bên nút `<` `>`, dải tên đầy đủ các đời máy cuộn ngang 1 hàng mượt ở sát đáy, lăn chuột trượt máy, di chuột máy trồi lên, giữ chuột trái xoay máy giữa.
     2. **Trang Chi Tiết Chia Đôi Màn Hình (`Kiểu A — Product Detail`):** Nửa trái sân khấu 3D xoay 360° giữ nguyên góc khi thả tay + nút đặt lại góc nhìn + đổi màu vỏ đồng bộ nền sân khấu & hình nền màn hình + thanh gập/mở riêng cho `iPhone Duo`; nửa phải bảng thông số đầy đủ chi tiết chia nhóm gọn gàng.
     3. **Chế độ Bóc Tách Linh Kiện 3D (`Teardown Mode`):** Tách biệt qua tab `[ Exterior | Teardown ]` (ẩn bảng chọn màu khi đang bóc tách), bung rời 7–9 cụm linh kiện thật theo thanh kéo `0%–100%`, không có danh sách tên linh kiện bên cạnh, di chuột hiện nhãn tên nhỏ, bấm vào từng linh kiện để sáng nổi và xem thông số riêng của linh kiện đó.
     4. **Trang So Sánh 2 Máy (`Compare Mode`):** So sánh tối đa 2 máy với 2 mô hình 3D đứng cạnh nhau đúng tỷ lệ kích thước thật (xoay độc lập từng máy, đổi màu riêng từng máy, gập/mở riêng `iPhone Duo`) và bảng thông số kèm bộ lọc *"Differences Only"*.
3. **What problem/requirement does it solve? (Giải quyết được vấn đề/yêu cầu gì?)**
   - Loại bỏ giới hạn của trang catalog ảnh tĩnh: mang lại trải nghiệm khám phá tiến hóa phần cứng iPhone trực quan bằng 3D tương tác, giải quyết bài toán tải nặng khi có 47+ model nhờ **cửa sổ trượt 3D ảo hóa (`Virtualized 5–7 Model Window`)** + **tải 2 lớp (vỏ ngoài trước, ruột linh kiện chỉ dựng khi vào Teardown)**, đồng thời cô lập dữ liệu sản phẩm thành Data Registry độc lập để mở rộng sang iPhone mới, MacBook, iPad hoặc ghép Trang Chủ ở Phase 2 mà không phải sửa kiến trúc cốt lõi.

---

## Section 1: Owner Request

### 1.1. Core Objective
Xây dựng website trưng bày và tra cứu chuyên sâu **toàn bộ các dòng điện thoại Apple iPhone từ iPhone 6 đến iPhone mới nhất hiện nay (cuối 2026: iPhone 18 Pro, 18 Pro Max, iPhone Duo)** với chuyển động mượt mà, khả năng tương tác trực tiếp trên mô hình 3D chuẩn xác, chế độ bóc tách linh kiện bên trong riêng biệt, và tính năng so sánh trực quan 2 máy. Hoàn thiện trọn vẹn **Phần Trang Sản Phẩm iPhone** trong Phase 1 trước khi thiết kế và tích hợp **Trang Chủ** ở Phase 2.

### 1.2. Explicit In-Scope (Phase 1)
- Đầy đủ **100% các mẫu iPhone thương mại từ iPhone 6 (2014) đến iPhone Duo (10/2026)** — tổng **47 mẫu**, bao gồm đầy đủ `Standard`, `Plus`, `s`, `SE (1/2/3)`, `mini`, `Pro`, `Pro Max`, `e (16e, 17e)`, `Air`, `iPhone Duo`.
- **Sân khấu Chọn Máy 3D (`Lineup Stage`):**
  - Mặc định đứng tại **iPhone 6** (`index 0`) khi mới mở trang, cuộn tiến dần lên đời mới nhất.
  - Bỏ dải thẻ ảnh vuông ở dưới; thay bằng cụm điều hướng đáy gồm tên máy liền trước/sau mờ hai bên nút `<` `>`, `STT / Tổng · Tên đầy đủ · Năm` ở giữa, và **dải tên đầy đủ tất cả các dòng máy 1 hàng ngang cuộn mượt** ở sát đáy (không chia vạch) để bấm nhảy thẳng tới bất kỳ máy nào.
  - Nền sân khấu tối giản sang trọng kiểu Apple, tự đổi màu mượt theo màu đặc trưng của máy giữa kèm phối màu chữ/nút tương phản dễ đọc; chữ tên dòng máy cỡ lớn mờ tinh tế sau lưng máy giữa. **Quy tắc chống trùng chữ:** Không đặt thêm nhãn tên máy giữa ở phía trên đầu máy; 2 máy đứng hai bên bình thường ẩn tên, chỉ hiện nhãn tên nổi khi di chuột vào làm máy trồi lên.
  - Máy ở giữa dùng màu phổ biến / được ưa chuộng nhất của đời đó; riêng `iPhone Duo` đứng ở tư thế **hé mở chữ V sang trọng**.
  - Desktop: lăn chuột trượt danh sách, di chuột qua máy nào máy đó trồi lên (2 máy bên cạnh chỉ hiện tên khi di chuột vào), giữ chuột trái trên máy giữa để xoay (chuyển máy khác rồi quay lại thì máy tự đứng thẳng lại), bấm nhanh vào máy để mở Trang Chi Tiết. Mobile/Tablet: vuốt ngang trượt danh sách, chạm 1 cái vào máy để mở Trang Chi Tiết.
- **Trang Chi Tiết Sản Phẩm (`Kiểu A — Split Screen`):**
  - Nửa trái: Mô hình 3D xoay 360° & zoom tự do; **giữ nguyên góc xoay tại chỗ khi thả tay**; có nút nhỏ `"Reset View / Đặt lại góc nhìn"`; bộ chấm chọn đổi màu thật của máy (đổi đồng bộ màu vỏ 3D, hình nền màn hình máy, màu nền sân khấu và bảng màu chữ/nút tương phản); với `iPhone Duo` có thanh kéo / nút **Gập – Mở (`0°`–`180°`)** chuyển mượt hiển thị giữa màn hình ngoài `5.4"` và màn hình trong `7.6"`.
  - Nửa phải: Bảng thông số kỹ thuật đầy đủ chi tiết (kích thước, trọng lượng, màn hình, chip/RAM/bộ nhớ, camera từng ống kính, pin/sạc, cổng kết nối, SIM, kháng nước IP, chất liệu, màu sắc) trình bày cân đối thành các nhóm mở/thu hoặc tab.
- **Chế độ Bóc Tách Linh Kiện 3D (`Teardown Mode`):**
  - Nằm ở tab/chế độ riêng `[ Exterior | Teardown ]` ngay đầu khung 3D của Trang Chi Tiết; **tạm ẩn bảng chọn màu** khi đang ở chế độ này.
  - Hoạt ảnh chuyển góc nghiêng và bung tách `7–9` cụm linh kiện cốt lõi đúng cấu trúc thật từng đời (`0%–100%` slider + nút Expand/Collapse); **không** hiển thị danh sách tên linh kiện bên cạnh; di chuột lên từng linh kiện tách rời hiện nhãn tên nhỏ gọn; bấm vào linh kiện nào thì khối đó sáng nổi lên (các phần khác mờ nhẹ) và khung bên phải hiện thông số chi tiết của riêng linh kiện đó kèm nút quay lại thông số máy.
- **Tính năng So Sánh (`Compare Mode`):**
  - So sánh tối đa **2 máy** cùng lúc (mở từ header hoặc bấm `"+ Compare"` từ Trang Chi Tiết).
  - Nửa trên đặt **2 mô hình 3D đứng cạnh nhau đúng tỷ lệ kích thước thực tế**; **mỗi máy xoay độc lập tự do**; cho phép **đổi màu riêng từng máy** và **gập/mở riêng `iPhone Duo`**.
  - Nửa dưới là bảng so sánh thông số đầy đủ kèm nút gạt **"Differences Only / Chỉ hiện điểm khác biệt"**.
- **Hệ thống vỏ ứng dụng dùng chung (`Cross-Cutting Shell`):**
  - Đa thiết bị `A + B`: Tự co giãn chuẩn trên Desktop/Tablet/Phone thật; riêng trên Desktop hiển thị thanh chuyển giả lập `[Desktop | Tablet | Phone]` + `[Full screen]` ở góc trên (tự ẩn khi mở trên thiết bị nhỏ/cảm ứng thật).
  - Song ngữ `EN | VI`: Mặc định **Tiếng Anh**, chuyển đổi mượt sang **Tiếng Việt** (giữ nguyên tên công nghệ riêng của Apple bằng tiếng Anh kèm mô tả ngắn tiếng Việt).
  - Âm thanh Web Audio phản hồi nhẹ, tinh tế (kèm nút Bật/Tắt loa).
  - Đồng bộ URL deep-link theo máy / tab / cặp so sánh đang xem.

### 1.3. Non-Goals / Out-of-Scope (Phase 1)
- **KHÔNG** xây dựng Trang Chủ (Homepage) hoặc các dòng sản phẩm Apple khác (`Mac`, `iPad`, `Watch`, `AirPods`) trong Phase 1 — chỉ chừa sẵn cấu trúc định tuyến và header slot cho Phase 2.
- **KHÔNG** có giỏ hàng, thanh toán, đặt hàng, tài khoản người dùng, bình luận hay backend CMS.
- **KHÔNG** có phần nội dung lịch sử, câu chuyện ra đời, hay cột mốc giai đoạn lịch sử của máy.
- **KHÔNG** có ô tìm kiếm hoặc bộ lọc tìm kiếm trên sân khấu Lineup.
- **KHÔNG** có thanh danh sách tên linh kiện bên cạnh ở chế độ Bóc tách, **KHÔNG** có nút chọn nhanh góc nhìn và **KHÔNG** có nút tắt/mở màn hình ở Trang Chi Tiết.

### 1.4. Non-Negotiable Constraints
1. Dữ liệu sản phẩm phải tách biệt hoàn toàn khỏi UI và bộ dựng 3D để bảo trì/bổ sung model mới không phá vỡ kiến trúc.
2. Không phụ thuộc bộ file `.glb` nặng từ bên ngoài ở ngày đầu; đồng thời cho phép gắn ghi đè model `.glb` tùy chọn theo `model.id` trong tương lai.
3. Mọi text/nút/thông số trên nền động phải đạt chuẩn tương phản dễ đọc (`WCAG AA >= 4.5:1`).
4. Giữ nguyên trạng thái góc xoay khi thả tay ở Trang Chi Tiết và xoay độc lập 2 máy ở Trang So Sánh.
5. **Zero-Stutter & Low-End Device Smoothness:** Toàn bộ thao tác kéo, lăn chuột, hover trồi lên, xoay 3D, đổi màu và bóc tách linh kiện phải vận hành mượt mà không giật lag hay đứng khựng cả trên máy cấu hình yếu (card đồ họa onboard, RAM thấp, điện thoại tầm trung/cũ) thông qua cơ chế tự động điều chỉnh chất lượng đồ họa (`Adaptive GPU Tiering`), biên dịch shader trước (`Shader Pre-Warming`), không cấp phát bộ nhớ trong vòng lặp khung hình, và ngủ/giảm nhịp render khi đứng yên.

---

## Section 2: Agreed Discussion Outcomes

### 2.1. Summary of Architectural Decisions

| Hạng mục | Quyết định đã thống nhất | Trạng thái |
|---|---|---|
| **Phạm vi sản phẩm** | 100% model từ `iPhone 6` đến `iPhone Duo` (`47` mẫu), bắt đầu từ `iPhone 6` | `AGREED` |
| **Thông số & Nội dung** | Đầy đủ thông số phần cứng & màu sắc; bỏ hoàn toàn lịch sử/câu chuyện máy | `AGREED` |
| **Màu đại diện Lineup** | Dùng màu phổ biến / đặc trưng được ưa chuộng nhất của từng đời | `AGREED` |
| **Chiến lược 3D (Option 1)** | Dựng hình 3D tham số chuẩn từng milimet + tải lười 2 lớp (vỏ trước, ruột sau) | `AGREED` |
| **Tư thế `iPhone Duo` Lineup** | Hé mở chữ V sang trọng (khoảng `118°` bản lề) | `AGREED` |
| **Sân khấu Lineup** | Bỏ thẻ vuông dưới; nền đổi mượt theo màu máy; chữ nền lớn mờ tinh tế sau lưng; tên đầy đủ + năm giữa `< >` kèm tên mờ máy trước/sau; dải tên đầy đủ 1 hàng cuộn ngang sát đáy | `AGREED` |
| **Tương tác Lineup** | Desktop: lăn chuột trượt máy, hover máy trồi lên, giữ chuột trái xoay máy giữa (reset khi rời máy), click mở Detail. Mobile: vuốt trượt máy, chạm mở Detail | `AGREED` |
| **Trang Chi Tiết (`Kiểu A`)** | Chia đôi màn hình; xoay giữ nguyên góc + nút Reset; đổi màu đồng bộ nền & màn hình; gập/mở `Duo`; bảng thông số chia nhóm gọn | `AGREED` |
| **Bóc tách linh kiện (`Teardown`)** | Tab riêng `[ Exterior | Teardown ]`; ẩn bảng màu; slider `0–100%`; không danh sách cạnh bên; hover hiện nhãn nhỏ; click sáng linh kiện + hiện thông số riêng bên phải | `AGREED` |
| **So sánh (`Compare`)** | Tối đa `2` máy; 2 mô hình 3D đứng cạnh nhau đúng tỷ lệ thật, xoay độc lập, đổi màu riêng, gập/mở riêng `Duo`; bảng thông số + nút "Chỉ hiện điểm khác biệt" | `AGREED` |
| **Đa thiết bị (`A+B`)** | Responsive toàn diện + thanh giả lập `[Desktop \| Tablet \| Phone]` & `Full screen` chỉ hiện trên Desktop | `AGREED` |
| **Tối ưu máy yếu** | Adaptive GPU Quality (`low \| medium \| high`), Shader Pre-Warm, Geometry/Material LRU Cache, Zero-Allocation frame loop, Idle frameloop sleep, tắt hiệu ứng nặng GPU trên máy yếu | `AGREED` |
| **Ngôn ngữ & Âm thanh** | Mặc định `EN`, chuyển `VI` (giữ tên công nghệ Apple + giải thích tiếng Việt); âm thanh Web Audio nhẹ + nút Mute; đồng bộ URL | `AGREED` |
| **Lộ trình bàn giao** | Hoàn thiện 100% Trang Sản Phẩm iPhone trước, Trang Chủ làm ở Phase 2 | `AGREED` |

### 2.2. Core Invariants & Ownership Boundaries

1. **Ownership Boundary 1 — Product Catalog & Spec Registry (`src/data/iphones/*`, `src/types/iphone.ts`)**
   - **Sở hữu:** Toàn bộ dữ liệu 47 model, màu sắc, màu hero phổ biến, kích thước milimet, cấu trúc cụm camera, thông số kỹ thuật, cấu trúc các cụm linh kiện bóc tách và cặp màu nền/tương phản (`ThemeContrastPalette`).
   - **Invariant:** UI và 3D Engine tuyệt đối không hard-code logic riêng cho tên model rải rác trong component; mọi biến thể hình học và màu sắc đều phải đọc qua schema chuẩn `IPhoneModelSpec`.
2. **Ownership Boundary 2 — Application & Navigation State (`src/store/useShowcaseStore.ts`, `src/lib/urlSync.ts`)**
   - **Sở hữu:** Model đang chọn (`activeModelId`), view đang mở (`lineup | detail | compare`), tab trong Detail (`exterior | teardown`), màu đang chọn của Detail & Compare Slots, góc gập `iPhone Duo`, thanh kéo `explodeProgress`, linh kiện đang chọn (`selectedComponentId`), trạng thái `viewportMode` (`desktop | tablet | phone`) & `isFullscreen`, ngôn ngữ (`en | vi`), và `isAudioEnabled`.
   - **Invariant:** Thay đổi bất kỳ state định tuyến chính nào (`view`, `activeModelId`, `detailTab`, `selectedColorId`, `compareIds`) đều đồng bộ 2 chiều với query/path URL để link chia sẻ luôn khôi phục đúng trạng thái.
3. **Ownership Boundary 3 — 3D WebGL Engine (`src/engine3d/*`)**
   - **Sở hữu:** Cửa sổ ảo hóa 5–7 model trên sân khấu Lineup, bộ phát hiện & điều tiết hiệu năng GPU (`AdaptiveQualityController`), bộ nhớ đệm hình học/vật liệu (`GeometryMaterialCache`), bộ dựng hình tham số (`ChassisBuilder`, `CameraIslandBuilder`, `DisplayScreenBuilder`, `FoldableDuoRig`), bộ dựng 7–9 cụm linh kiện `TeardownAssemblyBuilder`, vật liệu PBR nhẹ tối ưu theo cấu hình máy, tính toán tỷ lệ kích thước thực tế (`1 unit = 100 mm`) và vòng đời giải phóng VRAM (`disposeObject3DTree`).
   - **Invariant:** Ở `Lineup Stage`, số lượng mesh iPhone được mount trong scene GPU không bao giờ vượt quá `WINDOW_RADIUS * 2 + 1` (tối đa `7` máy trên máy khỏe, thu gọn xuống `5` máy trên máy yếu), giữ số draw-call thấp và hằng số bất kể catalog có 47 hay 100+ máy. Ruột linh kiện (`TeardownAssembly`) chỉ được khởi tạo khi `detailTab === 'teardown'`. Tuyệt đối không dùng `MeshReflectorMaterial` (render scene 2 lần/frame) hay `transmission` multi-pass trên mức `'low'`/`'medium'`. Tuyệt đối không cấp phát object (`new THREE.Vector3/Color`, React `setState`) bên trong `useFrame`.
4. **Ownership Boundary 4 — Presentation UI, Responsive Shell & Audio (`src/components/*`, `src/audio/*`, `src/i18n/*`)**
   - **Sở hữu:** Khung giả lập `Desktop | Tablet | Phone`, bảng thông số Kiểu A, dải tên máy cuộn ngang sát đáy, điều khiển cảm ứng/chuột, bộ tổng hợp âm thanh Web Audio API và từ điển song ngữ `EN/VI`.
   - **Invariant:** Thành phần UI không chứa toán học ma trận 3D; bộ âm thanh Web Audio luôn bọc trong `try/catch` và chỉ phát khi đã có cử chỉ tương tác từ người dùng và `isAudioEnabled === true`.

### 2.3. Trade-offs Evaluated
- **Procedural Parametric 3D + Optional GLB Override vs. 47 Static External GLBs:** Chọn Procedural Parametric cho Phase 1 giúp tổng dung lượng tải ban đầu nhỏ (`< 300 KB` gzip cho toàn bộ logic dựng hình + dữ liệu 47 máy), đảm bảo chính xác tuyệt đối kích thước từng milimet ngoài đời thực khi đứng cạnh nhau ở Compare Mode, đồng bộ đổi màu PBR tức thì và cho phép gắn `.glb` riêng cho từng `id` sau này. Phương án 47 file `.glb` rời bị loại do tổng dung lượng hàng trăm MB gây nghẽn tải và không đồng nhất tỷ lệ/vật liệu.
- **Virtualized 3D Lineup Window (`<= 7` active meshes) vs. Mounting All 47 3D Meshes:** Mount cả 47 mô hình WebGL cùng lúc sẽ làm tràn bộ nhớ GPU trên iOS/Android Safari và giảm FPS dưới 20fps. Cửa sổ ảo hóa chỉ giữ 3 máy trái + 1 máy giữa + 3 máy phải là đủ lấp đầy mọi tỉ lệ màn hình rộng mà vẫn giữ mượt 60fps.
- **Unified Responsive Container Simulator vs. Nested `<iframe>`:** Dùng wrapper khung viewport có container/CSS-variable breakpoint mô phỏng `Tablet (768x1024)` và `Phone (390x844)` dùng chung 1 WebGL context và 1 Zustand store, tránh tạo nhiều WebGL context (vốn bị trình duyệt giới hạn tối đa ~8–16 context và mất trạng thái khi bấm chuyển thiết bị).

### 2.4. Residual Open Questions
- `None` — Toàn bộ yêu cầu chức năng, tương tác, ngoại lệ và phạm vi Phase 1 đã được thống nhất đầy đủ. (Trang Chủ và các dòng sản phẩm Apple khác sẽ được thảo luận ở Phase 2 sau khi Phase 1 hoàn thiện).

---

## Section 3: Implementation Approach

### 3.1. Chosen Tech Stack
Môi trường đã xác minh: `Node.js v26.13.0`, `npm 11.20.0`.
- **Framework:** `Next.js` (`15.x` hoặc `16.x`, App Router, TypeScript strict) — sẵn sàng mở rộng đường dẫn cho Phase 2 (`/` Trang Chủ + `/iphones` + `/compare`) với hiệu năng tối ưu. Toàn bộ WebGL Canvas bọc trong Client Component (`'use client'`) và `next/dynamic(..., { ssr: false })` để đảm bảo SSR an toàn tuyệt đối.
- **3D & Animation:** `three`, `@types/three`, `@react-three/fiber` (`^9.x` tương thích React 19), `@react-three/drei` (`^10.x` tương thích React 19), `gsap` (cho chuyển động trồi lên, lướt sân khấu, tách lớp mượt và chuyển màu nền). *(Lưu ý Coder: Luôn kiểm tra đồng bộ React 19 với R3F v9 / Drei v10 khi cài `npm install` để tránh xung đột peer dependency).*
- **State & Styling:** `zustand` (state tập trung + URL sync), `tailwindcss` (CSS variables cho dynamic contrast theme & simulator viewport scaling), `lucide-react` (icon tối giản chuẩn Apple).
- **Testing & Quality:** `vitest` + `@testing-library/react` (unit/integration cho data catalog, contrast math, URL sync, pointer disambiguation) + `@playwright/test` (E2E kiểm tra luồng Lineup -> Detail -> Teardown -> Compare -> Device Switcher -> EN/VI).

### 3.2. Explicit 4-Part Change Delta (As-Is -> Should-Be)

| Hạng mục | Thực trạng (`As-Is`) | Thay đổi (`Delta`) | Vấn đề được giải quyết |
|---|---|---|---|
| **Added** | Không có mã nguồn web | Khởi tạo dự án Next.js + TypeScript + Three.js (`src/types/`, `src/data/iphones/`, `src/engine3d/`, `src/store/`, `src/components/`, `src/audio/`, `src/i18n/`, `tests/`) | Tạo nền tảng sản xuất đầy đủ cho toàn bộ showcase iPhone 3D từ `iPhone 6` đến `iPhone Duo` |
| **Removed** | Không có | Không giữ dải thẻ ảnh vuông kiểu Vessel, không có thanh tìm kiếm/lọc, không có panel lịch sử, không có nút góc nhìn nhanh, không có danh sách linh kiện cạnh bên | Đảm bảo giao diện tinh giản đúng chỉ đạo của Owner, tránh rối mắt và thừa thao tác |
| **Modified** | File `.gitignore`, `AGENTS.md`, `CLAUDE.md` giữ nguyên vai trò quản lý repo | Đưa `/iphones` (hoặc `/` trỏ tạm sang Showcase trong Phase 1 qua component `ShowcaseShell`) vào định tuyến sạch có sẵn slot `Home` (disabled/hidden tới Phase 2) | Cho phép hoàn thiện 100% Trang Sản Phẩm trước rồi gắn Trang Chủ vào sau không cần tái cấu trúc |

### 3.3. Phase 2 Compatibility Strategy (Trang Chủ & Các Dòng Apple Khác)
- Trong Phase 1, `src/app/page.tsx` render trực tiếp `<IphoneShowcaseRoot />` (hoặc đồng bộ với `/iphones`), và `TopHeaderBar` dùng chung một `<BrandShell>` nhận prop `navItems`.
- Khi bước sang Phase 2, chỉ cần thay `src/app/page.tsx` thành Trang Chủ mới và trỏ `<IphoneShowcaseRoot />` tại `/iphones` (kèm mở rộng thêm `src/data/ipads/`, `src/data/macs/` dùng chung `engine3d` & `CompareView` chuẩn hóa). Không có thành phần nào trong `engine3d` hay `IphoneShowcaseRoot` bị gắn cứng vào URL `/`.

---

## Section 4: Detailed Implementation Blueprint (Coder-Ready)

### 4.1. Touch-Map (File & Module Ownership)

```text
package.json                                 # Next.js, R3F, Drei, Three, GSAP, Zustand, Tailwind, Vitest, Playwright
tsconfig.json                                # Strict TS config + @/* path alias
next.config.ts                               # App config (transpilePackages: ['three'])
src/
├── app/
│   ├── layout.tsx                           # Root HTML, Inter/SF-like sans font stack, metadata, ViewportShell wrapper
│   ├── globals.css                          # CSS variables (--stage-bg, --stage-fg, --stage-muted, --stage-accent), custom scrollbar hide
│   └── page.tsx                             # Entry point Phase 1: mounts <ShowcaseClientEntry />
├── types/
│   ├── iphone.ts                            # IPhoneModelSpec, IPhoneColorVariant, TeardownComponentSpec, FoldSpec, ChassisFamily
│   └── showcase.ts                          # ShowcaseView, DetailTab, ViewportPreset, Locale, ThemeContrastPalette, CompareSlotState
├── data/
│   └── iphones/
│       ├── index.ts                         # Ordered export `IPHONE_CATALOG` (47 models: iPhone 6 -> iPhone Duo) + lookup Map
│       ├── era-home-button.ts               # iPhone 6 -> iPhone SE (3rd gen) specs + hero colors
│       ├── era-notch.ts                     # iPhone X -> iPhone 14 specs + hero colors
│       ├── era-dynamic-island.ts            # iPhone 14 Pro -> iPhone 18 Pro Max specs + hero colors
│       ├── era-foldable.ts                  # iPhone Duo specs (folded/unfolded) + hero colors
│       └── teardown-templates.ts            # Shared 7-9 internal sub-assembly specs mapped per architecture era
├── lib/
│   ├── contrastPalette.ts                   # computeContrastPalette(), resolveStageThemeForColor()
│   ├── urlSync.ts                           # parseStateFromUrl(), buildUrlQueryFromState()
│   └── pointerGuard.ts                      # createTapVsDragDetector(), DRAG_THRESHOLD_PX, TAP_MAX_MS
├── i18n/
│   ├── dictionary.ts                        # UI strings EN (default) & VI + Apple tech term bilingual glosses
│   └── useTranslation.ts                    # Hook returning localized labels & spec formatter
├── audio/
│   └── tactileAudio.ts                      # TactileAudioEngine class (Web Audio API procedural clicks, hover tick, teardown whoosh)
├── store/
│   └── useShowcaseStore.ts                  # Zustand central state for Lineup, Detail, Teardown, Compare, Viewport, Audio, Locale
├── engine3d/
│   ├── constants.ts                         # MM_TO_UNIT = 0.01, LINEUP_SLOT_GAP = 1.65, HOVER_RISE_Y = 0.18, DUO_LINEUP_FOLD_DEG = 118, resolveLineupCameraDistance()
│   ├── performanceTier.ts                   # detectAdaptiveGpuTier(), AdaptiveQualityController (auto FPS governor, DPR scaling, idle frameloop pause)
│   ├── geometryCache.ts                     # GeometryMaterialCache (LRU cache by chassisProfile/bevel segments + shared base geometries)
│   ├── shaderPrewarm.ts                     # prewarmStageShaders() (compile shaders + idle pre-bake neighbor screen textures)
│   ├── dispose.ts                           # disposeObject3DTree() for GPU texture/geometry/material cleanup
│   ├── materials.ts                         # createChassisMaterial(), createGlassMaterial(), createScreenWallpaperTexture()
│   ├── chassisBuilder.ts                    # buildIphoneExteriorGroup() (single entry point; delegates to duoFoldBuilder when isFoldable=true)
│   ├── duoFoldBuilder.ts                    # buildFoldableDuoGroup(), applyDuoFoldAngle() (0°..180° dual-panel hinge & active screen swap)
│   ├── teardownBuilder.ts                   # buildTeardownAssemblies(), applyExplodeProgress() (7-9 internal layers per device era)
│   ├── StudioLighting.tsx                   # Procedural studio environment lights + single-pass contact shadow & gradient floor sweep
│   ├── LineupStage3D.tsx                    # Virtualized sliding 3D lineup, hover-rise GSAP spring, center-phone drag-rotate + reset on leave
│   ├── DetailStage3D.tsx                    # Free 360 orbit (persist on release), zoom, reset-view trigger, Duo fold rig, Teardown raycast/select
│   ├── CompareStage3D.tsx                   # Single Canvas + fixed camera + 2 independent pointer-drag model groups (leftSlotGroup / rightSlotGroup)
└── components/
    ├── ShowcaseClientEntry.tsx              # Dynamic ssr:false wrapper, URL hydration, keyboard ESC/Arrow listeners
    ├── ViewportFrameShell.tsx               # A+B shell: true responsive + Desktop-only [Desktop|Tablet|Phone] & [Full screen] simulator
    ├── TopHeaderBar.tsx                     # Brand mark, Viewport switcher (Desktop only), Compare counter badge, Audio mute toggle, EN/VI toggle
    ├── LineupOverlayUI.tsx                  # Center huge faded watermark title, < prevName | idx/total · Name · Year | nextName >, smooth 1-row bottom model strip
    ├── DetailSplitView.tsx                  # Kiểu A 50/50 split layout: Top Back/Compare actions, left 3D controls (Exterior|Teardown tab, colors, Reset, Duo slider, Explode slider + Expand All/Collapse), right panel
    ├── SpecAccordionPanel.tsx               # Balanced grouped hardware specs (5 collapsible/tabbed sections) + localized Apple tech glosses
    ├── TeardownComponentPanel.tsx           # Detail panel for clicked internal component + "Back to device specs" button
    └── CompareView.tsx                      # Top Back button, 2-slot model selector, dual independent 3D stage (color/fold controls per slot), Diff-only comparison table
tests/
├── unit/
│   ├── catalog.test.ts                      # Verifies 47 unique models, iPhone 6 first, valid heroColorId, positive dimensions & complete specs
│   ├── contrastPalette.test.ts              # Verifies WCAG AA contrast >= 4.5 for every color stage palette
│   ├── urlSync.test.ts                      # Round-trip URL parsing/serialization
│   ├── pointerGuard.test.ts                 # Tap vs Drag disambiguation edge cases
│   └── performanceTier.test.ts              # Adaptive GPU tiering, auto-downgrade & LRU geometry cache eviction
└── e2e/
    └── showcase.spec.ts                     # Playwright checks: Lineup scroll/scrubber -> Detail Kiểu A -> Color/Stage sync -> Teardown explode -> Compare 2 devices -> Viewport switcher
```

---

### 4.2. Contracts, Interfaces & Schemas

#### `src/types/iphone.ts`
```typescript
export type ChassisProfile =
  | 'rounded-aluminum-home'     // iPhone 6, 6s, 7, 8, SE2, SE3
  | 'flat-aluminum-home'        // iPhone SE (1st gen)
  | 'rounded-glass-steel-notch' // iPhone X, XS, XS Max
  | 'rounded-aluminum-notch'    // iPhone XR, 11
  | 'flat-aluminum-notch'       // iPhone 12, 12 mini, 13, 13 mini, 14, 14 Plus
  | 'flat-steel-notch'          // iPhone 12 Pro, 12 Pro Max, 13 Pro, 13 Pro Max
  | 'flat-steel-island'         // iPhone 14 Pro, 14 Pro Max
  | 'contoured-aluminum-notch'  // iPhone 16e, 17e
  | 'contoured-aluminum-island' // iPhone 15, 15 Plus, 16, 16 Plus, 17
  | 'contoured-titanium-island' // iPhone 15 Pro, 15 Pro Max, 16 Pro, 16 Pro Max, 17 Air, 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max
  | 'foldable-book-titanium';   // iPhone Duo

export type CameraLayoutType =
  | 'single-flat'               // 6, 6s, 7, 8, SE1, SE2, SE3, XR, 16e, 17e, 17 Air
  | 'dual-horizontal-pill'      // 7 Plus, 8 Plus
  | 'dual-vertical-pill'        // X, XS, XS Max, 16, 16 Plus, 17
  | 'dual-diagonal-square'      // 13, 13 mini, 14, 14 Plus, 15, 15 Plus
  | 'dual-vertical-square'      // 11, 12, 12 mini
  | 'triple-pro-square'         // 11 Pro -> 16 Pro Max
  | 'triple-pro-bar'            // 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max
  | 'dual-foldable-bar';        // iPhone Duo

export type BatteryShapeType = 'straight-bar' | 'l-shaped-single' | 'dual-cell-split';

export interface BilingualText {
  en: string;
  vi: string;
}

export interface IPhoneColorVariant {
  id: string;
  name: BilingualText;
  bodyHex: string;             // Main back glass / anodized tone
  railHex: string;             // Frame / chassis edge tone
  metalness: number;           // 0.0 - 1.0
  roughness: number;           // 0.0 - 1.0
  wallpaperGradient: [string, string, string]; // Synced 3D screen wallpaper colors
  stageBackgroundHex: string;  // Stage backdrop color synced to this finish
  stageFloorTintHex: string;   // Subtle floor reflection tint
}

export interface IPhoneDimensions {
  heightMm: number;
  widthMm: number;
  depthMm: number;
  weightG: number;
  folded?: {
    heightMm: number;
    widthMm: number;
    depthMm: number;
  };
}

export interface IPhoneDisplaySpec {
  sizeInches: number;
  panelType: BilingualText;
  resolutionPx: string;
  ppi: number;
  refreshRateHz: string;       // e.g., "60Hz" or "1–120Hz ProMotion"
  peakBrightnessNits: string;
  cutoutType: 'bezel-home' | 'notch' | 'dynamic-island' | 'under-display-hole';
  outerDisplay?: {             // Dedicated to iPhone Duo
    sizeInches: number;
    resolutionPx: string;
    ppi: number;
    refreshRateHz: string;
  };
}

export interface IPhoneCameraSpec {
  layout: CameraLayoutType;
  rearModules: BilingualText[]; // Each lens detail (Main, Ultra Wide, Telephoto)
  frontCamera: BilingualText;
  videoRecording: BilingualText;
}

export interface IPhoneChipMemorySpec {
  chipName: string;
  processNm: string;
  cpuSpec: BilingualText;
  gpuSpec: BilingualText;
  neuralEngine: BilingualText;
  ramGb: string;
  storageOptions: string[];    // e.g. ["256GB", "512GB", "1TB", "2TB"]
}

export interface IPhoneBatteryConnectivitySpec {
  batteryMah: string;
  batteryShape: BatteryShapeType;
  videoPlaybackHours: string;
  wiredCharging: BilingualText;
  wirelessCharging: BilingualText;
  portType: 'Lightning' | 'USB-C (USB 2.0)' | 'USB-C (USB 3.2 Gen 2)';
  simSupport: BilingualText;
  cellular: string;
  wifiBluetooth: string;
  biometrics: 'Touch ID' | 'Face ID';
  waterResistance: string;     // e.g. "None", "IP67", "IP68 (6m / 30 min)"
  frameMaterial: BilingualText;
}

export type TeardownComponentCategory =
  | 'display-assembly'
  | 'front-sensor-array'
  | 'battery-cell'
  | 'logic-board-soc'
  | 'rear-camera-module'
  | 'taptic-speaker-module'
  | 'charging-coil-magsafe'
  | 'chassis-frame'
  | 'back-glass-assembly';

export interface TeardownComponentSpec {
  id: TeardownComponentCategory;
  name: BilingualText;
  shortLabel: BilingualText;   // Micro-label shown on hover in Teardown mode
  layerIndex: number;          // Explode depth ordering (front to back)
  summary: BilingualText;
  keySpecs: Array<{
    label: BilingualText;
    value: BilingualText;
  }>;
}

export interface IPhoneModelSpec {
  id: string;                  // URL-safe slug e.g. "iphone-6", "iphone-18-pro-max", "iphone-duo"
  order: number;               // 1..47 chronological starting at iPhone 6
  name: string;                // Display title e.g. "iPhone 15 Pro Max"
  shortStripLabel: string;     // Concise bottom strip label e.g. "15 Pro Max", "Duo"
  watermarkText: string;       // Huge subtle backdrop word e.g. "15 PRO MAX", "DUO"
  seriesGroup: string;         // "6", "6s", "SE", "7", "8", "X", "11", "12", "13", "14", "15", "16", "17", "18", "Duo"
  releaseYear: number;
  isFoldable?: boolean;
  chassisProfile: ChassisProfile;
  heroColorId: string;         // Most popular / signature finish shown in Lineup Stage
  colors: IPhoneColorVariant[];
  dimensions: IPhoneDimensions;
  display: IPhoneDisplaySpec;
  camera: IPhoneCameraSpec;
  performance: IPhoneChipMemorySpec;
  connectivity: IPhoneBatteryConnectivitySpec;
  teardownComponents: TeardownComponentSpec[];
  optionalExternalGlbUrl?: string; // Future Phase 2+ high-detail CAD override hook
}
```

#### `src/types/showcase.ts`
```typescript
export type ShowcaseView = 'lineup' | 'detail' | 'compare';
export type DetailTab = 'exterior' | 'teardown';
export type ViewportPreset = 'desktop' | 'tablet' | 'phone';
export type Locale = 'en' | 'vi';

export interface ThemeContrastPalette {
  backgroundHex: string;
  floorTintHex: string;
  isLightBackground: boolean;
  textPrimary: string;         // Guaranteed >= 4.5:1 against backgroundHex
  textSecondary: string;
  textMuted: string;
  surfaceGlass: string;
  surfaceBorder: string;
  accentBg: string;
  accentText: string;
}

export interface CompareSlotState {
  modelId: string;
  colorId: string;
  duoFoldAngle: number;        // 0 (closed) .. 180 (flat open)
}
```

---

### 4.3. Complete 47-Model Catalog & Signature Popular Color Matrix

Dưới đây là bảng chuẩn 47 model theo đúng thứ tự thời gian (`order 1..47`, bắt đầu từ `iPhone 6` khi mở web), kèm `heroColorId` đại diện cho màu phổ biến/đặc trưng nhất theo dữ liệu thị trường (CIRP / Apple launch signature) và `chassisProfile` để Coder dựng đúng khuôn hình học:

| # | `id` | `name` | `releaseYear` | `heroColorId` (Phổ biến/Đặc trưng) | `chassisProfile` | `camera.layout` |
|---|---|---|---|---|---|---|
| 1 | `iphone-6` | iPhone 6 | 2014 | `space-gray` | `rounded-aluminum-home` | `single-flat` |
| 2 | `iphone-6-plus` | iPhone 6 Plus | 2014 | `space-gray` | `rounded-aluminum-home` | `single-flat` |
| 3 | `iphone-6s` | iPhone 6s | 2015 | `rose-gold` | `rounded-aluminum-home` | `single-flat` |
| 4 | `iphone-6s-plus` | iPhone 6s Plus | 2015 | `rose-gold` | `rounded-aluminum-home` | `single-flat` |
| 5 | `iphone-se-1` | iPhone SE (1st gen) | 2016 | `space-gray` | `flat-aluminum-home` | `single-flat` |
| 6 | `iphone-7` | iPhone 7 | 2016 | `jet-black` | `rounded-aluminum-home` | `single-flat` |
| 7 | `iphone-7-plus` | iPhone 7 Plus | 2016 | `matte-black` | `rounded-aluminum-home` | `dual-horizontal-pill` |
| 8 | `iphone-8` | iPhone 8 | 2017 | `space-gray` | `rounded-aluminum-home` | `single-flat` |
| 9 | `iphone-8-plus` | iPhone 8 Plus | 2017 | `gold` | `rounded-aluminum-home` | `dual-horizontal-pill` |
| 10 | `iphone-x` | iPhone X | 2017 | `space-gray` | `rounded-glass-steel-notch` | `dual-vertical-pill` |
| 11 | `iphone-xr` | iPhone XR | 2018 | `blue` | `rounded-aluminum-notch` | `single-flat` |
| 12 | `iphone-xs` | iPhone XS | 2018 | `gold` | `rounded-glass-steel-notch` | `dual-vertical-pill` |
| 13 | `iphone-xs-max` | iPhone XS Max | 2018 | `gold` | `rounded-glass-steel-notch` | `dual-vertical-pill` |
| 14 | `iphone-11` | iPhone 11 | 2019 | `black` | `rounded-aluminum-notch` | `dual-vertical-square` |
| 15 | `iphone-11-pro` | iPhone 11 Pro | 2019 | `midnight-green` | `rounded-glass-steel-notch` | `triple-pro-square` |
| 16 | `iphone-11-pro-max` | iPhone 11 Pro Max | 2019 | `midnight-green` | `rounded-glass-steel-notch` | `triple-pro-square` |
| 17 | `iphone-se-2` | iPhone SE (2nd gen) | 2020 | `black` | `rounded-aluminum-home` | `single-flat` |
| 18 | `iphone-12-mini` | iPhone 12 mini | 2020 | `blue` | `flat-aluminum-notch` | `dual-vertical-square` |
| 19 | `iphone-12` | iPhone 12 | 2020 | `blue` | `flat-aluminum-notch` | `dual-vertical-square` |
| 20 | `iphone-12-pro` | iPhone 12 Pro | 2020 | `pacific-blue` | `flat-steel-notch` | `triple-pro-square` |
| 21 | `iphone-12-pro-max` | iPhone 12 Pro Max | 2020 | `pacific-blue` | `flat-steel-notch` | `triple-pro-square` |
| 22 | `iphone-13-mini` | iPhone 13 mini | 2021 | `midnight` | `flat-aluminum-notch` | `dual-diagonal-square` |
| 23 | `iphone-13` | iPhone 13 | 2021 | `midnight` | `flat-aluminum-notch` | `dual-diagonal-square` |
| 24 | `iphone-13-pro` | iPhone 13 Pro | 2021 | `sierra-blue` | `flat-steel-notch` | `triple-pro-square` |
| 25 | `iphone-13-pro-max` | iPhone 13 Pro Max | 2021 | `sierra-blue` | `flat-steel-notch` | `triple-pro-square` |
| 26 | `iphone-se-3` | iPhone SE (3rd gen) | 2022 | `midnight` | `rounded-aluminum-home` | `single-flat` |
| 27 | `iphone-14` | iPhone 14 | 2022 | `blue` | `flat-aluminum-notch` | `dual-diagonal-square` |
| 28 | `iphone-14-plus` | iPhone 14 Plus | 2022 | `purple` | `flat-aluminum-notch` | `dual-diagonal-square` |
| 29 | `iphone-14-pro` | iPhone 14 Pro | 2022 | `deep-purple` | `flat-steel-island` | `triple-pro-square` |
| 30 | `iphone-14-pro-max` | iPhone 14 Pro Max | 2022 | `deep-purple` | `flat-steel-island` | `triple-pro-square` |
| 31 | `iphone-15` | iPhone 15 | 2023 | `black` | `contoured-aluminum-island` | `dual-diagonal-square` |
| 32 | `iphone-15-plus` | iPhone 15 Plus | 2023 | `pink` | `contoured-aluminum-island` | `dual-diagonal-square` |
| 33 | `iphone-15-pro` | iPhone 15 Pro | 2023 | `natural-titanium` | `contoured-titanium-island` | `triple-pro-square` |
| 34 | `iphone-15-pro-max` | iPhone 15 Pro Max | 2023 | `natural-titanium` | `contoured-titanium-island` | `triple-pro-square` |
| 35 | `iphone-16` | iPhone 16 | 2024 | `ultramarine` | `contoured-aluminum-island` | `dual-vertical-pill` |
| 36 | `iphone-16-plus` | iPhone 16 Plus | 2024 | `teal` | `contoured-aluminum-island` | `dual-vertical-pill` |
| 37 | `iphone-16-pro` | iPhone 16 Pro | 2024 | `desert-titanium` | `contoured-titanium-island` | `triple-pro-square` |
| 38 | `iphone-16-pro-max` | iPhone 16 Pro Max | 2024 | `desert-titanium` | `contoured-titanium-island` | `triple-pro-square` |
| 39 | `iphone-16e` | iPhone 16e | 2025 | `black` | `contoured-aluminum-notch` | `single-flat` |
| 40 | `iphone-17` | iPhone 17 | 2025 | `mist-blue` | `contoured-aluminum-island` | `dual-vertical-pill` |
| 41 | `iphone-17-air` | iPhone 17 Air | 2025 | `sky-blue` | `contoured-titanium-island` | `single-flat` |
| 42 | `iphone-17-pro` | iPhone 17 Pro | 2025 | `cosmic-orange` | `contoured-titanium-island` | `triple-pro-bar` |
| 43 | `iphone-17-pro-max` | iPhone 17 Pro Max | 2025 | `cosmic-orange` | `contoured-titanium-island` | `triple-pro-bar` |
| 44 | `iphone-17e` | iPhone 17e | 2026 | `black` | `contoured-aluminum-notch` | `single-flat` |
| 45 | `iphone-18-pro` | iPhone 18 Pro | 2026 | `burgundy` | `contoured-titanium-island` | `triple-pro-bar` |
| 46 | `iphone-18-pro-max` | iPhone 18 Pro Max | 2026 | `burgundy` | `contoured-titanium-island` | `triple-pro-bar` |
| 47 | `iphone-duo` | iPhone Duo | 2026 | `night-sky` | `foldable-book-titanium` | `dual-foldable-bar` |

*(Ghi chú cho Coder: Với `iPhone SE (1st gen)` dùng thẳng `chassisProfile = 'flat-aluminum-home'` theo kích thước `123.8 × 58.6 × 7.6 mm`; với `iPhone 16e` và `iPhone 17e` dùng thẳng `chassisProfile = 'contoured-aluminum-notch'` theo kích thước `146.7 × 71.5 × 7.8 mm`; với `iPhone Duo`, hỗ trợ đầy đủ 2 bộ kích thước gập `117.8 × 84.1 × 11.3 mm` và mở `117.8 × 164.6 × 5.2 mm`, trọng lượng `254 g`, 2 màu `Night Sky` & `Star White`, bộ nhớ `256GB / 512GB / 1TB / 2TB`).*

---

### 4.4. Concrete Symbols (Functions, Hooks, Classes & Store Actions)

#### A. Central Store (`src/store/useShowcaseStore.ts`)
- State properties:
  - `view: ShowcaseView` (`'lineup'`)
  - `activeIndex: number` (`0` -> `iPhone 6`)
  - `hoveredLineupIndex: number | null`
  - `detailTab: DetailTab` (`'exterior'`)
  - `detailColorId: string`
  - `detailResetNonce: number` (incremented by `"Reset View"` button to animate camera/model back to default angle)
  - `detailDuoFoldAngle: number` (`118` by default when opening Detail from Lineup so V-shape transitions smoothly without snapping; user can scrub `0°..180°`)
  - `prevExteriorDuoFoldAngle: number` (`118` — stores last Exterior fold angle before Teardown forces `180°`, restored when switching back to Exterior)
  - `explodeProgress: number` (`0.0` .. `1.0`)
  - `selectedComponentId: TeardownComponentCategory | null`
  - `hoveredComponentId: TeardownComponentCategory | null`
  - `compareSlots: [CompareSlotState, CompareSlotState]` (defaults to `[{ modelId: 'iphone-6', colorId: 'space-gray', duoFoldAngle: 180 }, { modelId: 'iphone-duo', colorId: 'night-sky', duoFoldAngle: 118 }]`)
  - `showDiffOnly: boolean` (`false`)
  - `viewportPreset: ViewportPreset` (`'desktop'`)
  - `isFullscreen: boolean` (`false`)
  - `locale: Locale` (`'en'`)
  - `isAudioEnabled: boolean` (`true`)
- Store actions:
  - `setActiveIndex(index: number): void` — clamps `0..IPHONE_CATALOG.length - 1`, clears `hoveredLineupIndex`, syncs URL.
  - `jumpToModelId(modelId: string, openDetail?: boolean): void`
  - `openDetailForModel(modelId: string): void` — resets `detailTab = 'exterior'`, sets `detailColorId = model.heroColorId`, sets `explodeProgress = 0`, `selectedComponentId = null`.
  - `returnToLineup(): void`
  - `setDetailTab(tab: DetailTab): void` — when switching to `'teardown'`, saves `prevExteriorDuoFoldAngle = detailDuoFoldAngle`, forces `detailDuoFoldAngle = 180` (flat) if foldable and auto-animates `explodeProgress` toward `0.65`; when switching back to `'exterior'`, resets `explodeProgress = 0`, `selectedComponentId = null`, and restores `detailDuoFoldAngle = prevExteriorDuoFoldAngle`.
  - `setDetailColorId(colorId: string): void`
  - `triggerResetDetailAngle(): void`
  - `setDetailDuoFoldAngle(angleDeg: number): void`
  - `setExplodeProgress(progress: number): void`
  - `selectTeardownComponent(componentId: TeardownComponentCategory | null): void`
  - `openCompareWithSeed(primaryModelId?: string): void`
  - `updateCompareSlot(slotIndex: 0 | 1, patch: Partial<CompareSlotState>): void`
  - `toggleShowDiffOnly(): void`
  - `setViewportPreset(preset: ViewportPreset): void`
  - `toggleFullscreen(): void`
  - `setLocale(locale: Locale): void`
  - `toggleAudio(): void`

#### B. Pure Utility & Audio Contracts
- `src/lib/contrastPalette.ts`:
  - `computeRelativeLuminance(hex: string): number`
  - `computeContrastRatio(fgHex: string, bgHex: string): number`
  - `resolveStageThemeForColor(color: IPhoneColorVariant): ThemeContrastPalette` — guarantees `computeContrastRatio(palette.textPrimary, palette.backgroundHex) >= 4.5` by selecting curated high-contrast Apple ink/accent tokens (not just pure black/white, e.g. warm ivory `#F5F2EB` on deep burgundy, slate ink `#14171C` on silver/mist blue).
- `src/lib/pointerGuard.ts`:
  - `DRAG_THRESHOLD_PX = 6`
  - `TAP_MAX_DURATION_MS = 260`
  - `createTapVsDragDetector()` returning `{ onPointerDown(x, y, timeMs), onPointerMove(x, y), onPointerUp(x, y, timeMs): 'tap' | 'drag' }`
- `src/lib/urlSync.ts`:
  - `parseStateFromUrl(search: string): Partial<ShowcaseUrlPatch>`
  - `buildUrlQueryFromState(state): string` (maps `?view=lineup&model=iphone-15`, `?view=detail&model=iphone-15-pro&color=natural-titanium&tab=teardown`, or `?view=compare&left=iphone-6&right=iphone-duo`).
- `src/audio/tactileAudio.ts`:
  - `class TactileAudioEngine`:
    - `playTick(pitchMultiplier?: number): void` (subtle 12ms damped click when crossing devices in Lineup or clicking bottom strip)
    - `playHoverRise(): void` (soft airy subtle swell on hover-rise)
    - `playSelectClick(): void` (crisp tactile tap on entering Detail / selecting color)
    - `playTeardownTransition(expanding: boolean): void` (smooth filtered sweep when toggling Teardown)
    - `setEnabled(enabled: boolean): void`

#### C. 3D Engine & Low-End Performance Contracts (`src/engine3d/*`)
- `src/engine3d/constants.ts`:
  - `MM_TO_UNIT = 0.01` (`163.4 mm -> 1.634 Three.js units`, ensuring exact real-world size ratio across all 47 devices in Lineup & Compare)
  - `LINEUP_SLOT_GAP = 1.65` (with dynamic width clearance `+0.55` added next to `iphone-duo` when standing in `118°` V-fold pose so neighboring devices never clip)
  - `HOVER_RISE_Y = 0.18`
  - `DUO_LINEUP_FOLD_DEG = 118`
  - `resolveLineupCameraDistance(aspectRatio: number): number` (pulls camera Z back cleanly when `aspectRatio < 0.8` — e.g. `Phone 390×844` — so center device + side hints stay well-framed)
- `src/engine3d/performanceTier.ts`:
  - `type GpuQualityTier = 'low' | 'medium' | 'high'`
  - `interface QualityTierBudget { tier: GpuQualityTier; dprRange: [number, number]; windowRadius: 2 | 3; bevelSegments: 4 | 8 | 12; wallpaperSizePx: [number, number]; enableRealtimeShadows: boolean; enableBackdropBlur: boolean; enableEnvironmentMap: boolean }`
  - `detectAdaptiveGpuTier(): QualityTierBudget` — inspects `navigator.hardwareConcurrency`, `navigator.deviceMemory`, WebGL `MAX_TEXTURE_SIZE` / `UNMASKED_RENDERER_WEBGL`, and viewport width to assign initial tier (`'low'` -> DPR `[0.85, 1]`, `windowRadius = 2` [5 phones max], `bevelSegments = 4`, wallpaper `256x512`, `enableRealtimeShadows = false`, `enableBackdropBlur = false`).
  - `class AdaptiveQualityController`:
    - `recordFrameDelta(deltaMs: number): QualityTierBudget | null` — tracks 45-frame sliding average; if `avgFrameMs > 22` (~< 45fps) for 1.5s, steps down one tier automatically (`high -> medium -> low`) without page reload.
    - `markInteractionActive(): void` & `shouldSleepFrameloop(nowMs: number): boolean` — enters demand/idle sleep (`frameloop = 'demand'`) after `3000ms` of zero pointer/wheel/animation activity, waking instantly on any gesture so weak laptops/phones stay cool and zero battery drain.
- `src/engine3d/geometryCache.ts`:
  - `class GeometryMaterialCache`:
    - `getOrCreateChassisGeometry(profile: ChassisProfile, dims: IPhoneDimensions, bevelSegments: number): THREE.BufferGeometry`
    - `getOrCreateSharedMaterial(key: string, factory: () => THREE.Material): THREE.Material`
    - `scheduleNeighborWallpaperPrebake(catalog: IPhoneModelSpec[], activeIndex: number, budget: QualityTierBudget): void` (uses `requestIdleCallback` with `setTimeout` fallback to pre-generate `CanvasTexture` for `activeIndex ± 1` before scroll arrives, eliminating scroll hitches)
    - `evictOutsideLruWindow(activeIndex: number, maxCachedModels: number): void` (keeps `MAX_CACHED_MODELS = 11` warm, calls `dispose()` beyond that)
- `src/engine3d/shaderPrewarm.ts`:
  - `prewarmStageShaders(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void` — runs `gl.compile(scene, camera)` once on boot so the very first hover/scroll/teardown transition has zero GLSL compile stutter.
- `src/engine3d/chassisBuilder.ts`:
  - `buildIphoneExteriorGroup(model: IPhoneModelSpec, color: IPhoneColorVariant, budget: QualityTierBudget, cache: GeometryMaterialCache): THREE.Group` — single unified entry point across Lineup, Detail, and Compare; automatically delegates to `buildFoldableDuoGroup()` when `model.isFoldable === true` so no stage view duplicates foldable branching.
  - `updateExteriorColorFinish(group: THREE.Group, color: IPhoneColorVariant): void`
- `src/engine3d/duoFoldBuilder.ts`:
  - `buildFoldableDuoGroup(model: IPhoneModelSpec, color: IPhoneColorVariant, budget: QualityTierBudget): THREE.Group`
  - `applyDuoFoldAngle(group: THREE.Group, angleDeg: number): void` (rotates left/right halves around spine hinge `0°..180°`; activates outer `5.4"` screen brightness when `angleDeg < 35` and inner `7.6"` foldable screen when `angleDeg >= 35`)
- `src/engine3d/teardownBuilder.ts`:
  - `buildTeardownAssemblies(model: IPhoneModelSpec, budget: QualityTierBudget): THREE.Group` (mounts 7–9 layered meshes tagged with `userData.componentId`)
  - `applyExplodeProgress(group: THREE.Group, progress: number, selectedId: TeardownComponentCategory | null, hoveredId: TeardownComponentCategory | null): void`
- `src/engine3d/dispose.ts`:
  - `disposeObject3DTree(root: THREE.Object3D): void`

---

### 4.5. Data Flow & State Transitions

1. **Initial Load & URL Hydration (`ShowcaseClientEntry`):**
   - Đọc URL query (`parseStateFromUrl`); nếu không có query thì mặc định `view = 'lineup'`, `activeIndex = 0` (`iPhone 6`), `locale = 'en'`, `detailColorId = model.heroColorId`.
   - `LineupStage3D` chỉ dựng 4 model đầu (`index 0..3`) ngay lập tức để thời gian hiển thị khung hình đầu `< 1s`.
2. **Lineup Interaction Flow (`LineupStage3D` + `LineupOverlayUI`):**
   - **Wheel on canvas (Desktop):** `onWheel` cộng dồn delta có quán tính mượt -> cập nhật `scrollProgress` -> snap vào `activeIndex` gần nhất -> gọi `audio.playTick()` -> cập nhật màu nền sân khấu qua `resolveStageThemeForColor(activeModel.heroColor)` (chỉ kích hoạt chuyển màu khi snap hoặc debounce `90ms` để tránh chớp nháy màu khi lăn nhanh qua nhiều đời máy) -> dải tên dưới đáy tự cuộn căn giữa `activeModel.shortStripLabel`.
   - **Hover on any visible phone:** Hover vào máy `i` -> nâng `position.y` lên `+HOVER_RISE_Y` mượt bằng `lerp` -> chỉ hiện nhãn tên nổi trên máy **khi `i !== activeIndex`** (tuyệt đối không hiện thêm nhãn tên phía trên máy giữa vì tên máy giữa đã đặt ở cụm `< STT/Tổng · Tên · Năm >` phía dưới) -> gọi `audio.playHoverRise()`.
   - **Left-drag on center phone (`i === activeIndex`):** `createTapVsDragDetector()` đo khoảng dịch chuyển; nếu `> 6px` thì xoay trực tiếp `mesh.rotation.y / x` của máy giữa tại chỗ (không trượt sang máy khác). Khi `activeIndex` đổi đi, máy rời khỏi trung tâm tự nội suy quay về góc đứng thẳng (`0, 0, 0`).
   - **Tap (`<= 6px` & `<= 260ms`) on center phone (hoặc Touch Tap trên mobile):** Gọi `openDetailForModel(activeModel.id)` -> chuyển mượt sang `DetailSplitView` (`Kiểu A`).
   - **Click any model on bottom horizontal strip:** Gọi `setActiveIndex(targetIndex)` -> sân khấu lướt mượt tới máy đó.
3. **Detail (`Kiểu A`) & Color/Fold Transition (`DetailSplitView` + `DetailStage3D`):**
   - Dùng duy nhất `OrbitControls` điều khiển Camera (`enableDamping = true`, `enablePan = false`, không tự xoay trả góc khi thả tay; tuyệt đối không trộn xoay `mesh.rotation` song song với `OrbitControls`). Nút `"Reset View"` nội suy mượt `camera.position` và `controls.target` về góc mặt trước chuẩn.
   - Đổi chấm màu -> `setDetailColorId()` -> cập nhật tức thì vật liệu vỏ 3D + texture hình nền màn hình + `ThemeContrastPalette` của sân khấu và chữ/nút toàn màn hình.
   - Kéo slider `iPhone Duo` (`0°..180°`) -> ghi trực tiếp vào `transientDuoFoldRef.current` để `useFrame` chạy `applyDuoFoldAngle()` ở 60fps không làm React re-render bảng thông số; đồng thời throttle cập nhật highlight kích thước (`Folded` vs `Unfolded`) ở bảng phải.
4. **Teardown Mode Transition (`DetailSplitView` + `teardownBuilder`):**
   - Bấm tab `[ Teardown ]` -> ẩn bảng chọn màu -> nếu là `iPhone Duo` lưu `prevExteriorDuoFoldAngle` và mở phẳng về `180°` -> dựng lười `buildTeardownAssemblies(model)` -> xoay camera góc nghiêng 3/4 và nâng `explodeProgress` lên `0.65`.
   - Kéo slider `0%..100%` -> ghi trực tiếp vào `transientExplodeRef.current` (hoặc `useShowcaseStore.subscribe` đọc ngay trong `useFrame` + throttle commit UI badge `%` mỗi `80ms` / `onPointerUp`) để dịch chuyển từng lớp dọc trục Z ở 60fps không giật React DOM -> di chuột lên lớp nào hiện nhãn tên nhỏ (`Html` / floating badge) -> bấm vào lớp nào đặt `selectedComponentId`, các lớp khác giảm opacity (`0.22`), lớp được chọn sáng nổi và cột phải chuyển sang `TeardownComponentPanel` (kèm nút `"← Back to Device Specs"`).
5. **Compare Mode (`CompareView` + `CompareStage3D`):**
   - **Cơ chế bắt buộc (1 `<Canvas>` duy nhất):** Render đúng **1 `<Canvas>` + 1 Camera cố định** nhìn thẳng vào `leftSlotGroup` (đặt ở `-slotX`) và `rightSlotGroup` (đặt ở `+slotX`) với tỷ lệ `MM_TO_UNIT = 0.01` để chiều cao/ngang/dày giữa 2 máy chuẩn xác 100% ngoài đời thực. **Không** gắn `OrbitControls` (tránh xung đột 2 máy chung 1 camera); thay vào đó xử lý `onPointerDown/Move` theo nửa trái vs nửa phải khung 3D (trên Mobile xếp dọc/ngang theo vùng của từng máy) để xoay `leftSlotGroup.rotation` và `rightSlotGroup.rotation` **hoàn toàn độc lập**, thả tay giữ nguyên góc. Mỗi slot có bộ chọn model, chọn màu riêng và slider gập/mở riêng nếu slot đó là `iPhone Duo`. Bấm `"Differences Only"` lọc ẩn các hàng thông số có giá trị giống hệt nhau giữa 2 máy.

---

### 4.6. Invariants & Edge Cases

1. **GPU Resource, Shader Pre-Warm & Low-End Device Smoothness Invariant:**
   - Mọi geometry/material/CanvasTexture của model trượt ra ngoài bộ đệm LRU (`MAX_CACHED_MODELS = 11`, cửa sổ render `5` máy trên `'low'` hoặc `7` máy trên `'medium'/'high'`) phải được giải phóng sạch qua `disposeObject3DTree()`.
   - **Zero-Allocation Frame Loop:** Cấm tuyệt đối cấp phát `new THREE.Vector3()`, `new THREE.Color()`, `new THREE.Matrix4()` hoặc gọi Zustand/React `setState()` bên trong `useFrame()`. Toàn bộ thao tác kéo slider (`explodeProgress`, `duoFoldAngle`), wheel inertia và hover-rise cập nhật trực tiếp qua `React.useRef` tới Three.js objects ở 60fps; UI React chỉ nhận snapshot cần thiết theo sự kiện rời rạc hoặc `React.memo` cô lập (`SpecAccordionPanel` không re-render khi đang xoay/kéo 3D).
   - **Single-Pass Floor Reflection (No Double-Render):** Cấm dùng `MeshReflectorMaterial` hoặc `transmission` pass đắt đỏ trên GPU yếu; mặt sàn studio dùng **single-pass gradient floor + baked radial contact shadow** kết hợp ánh sáng directional/hemisphere nhẹ, giữ 1 lượt render duy nhất mỗi khung hình.
   - **Auto-Downgrade & Idle Sleep:** `AdaptiveQualityController` tự hạ DPR xuống `1.0` (`0.85` fallback) và tắt CSS `backdrop-filter: blur(...)` trên các lớp phủ UI khi ở `'low'` tier (thay bằng nền bán trong suốt sắc nét) để không gây nghẽn compositor trên Intel onboard / điện thoại RAM 4GB; đồng thời chuyển sang `frameloop="demand"` sau 3 giây đứng yên không tương tác.
   - **Shader Pre-Warm & Idle Texture Pre-Bake:** Chạy `prewarmStageShaders()` lúc khởi động và pre-bake texture màn hình của máy `±1` trong `requestIdleCallback` để thao tác lăn chuột sang đời máy mới không bao giờ bị khựng khung hình.
2. **Tap vs Drag Disambiguation Invariant:**
   - Trên máy giữa ở Lineup Stage, thao tác giữ chuột trái để xoay **tuyệt đối không** kích hoạt chuyển trang Detail khi thả chuột nếu tổng quãng đường di chuyển `> 6px`.
3. **Teardown & Foldable Clipping Guard:**
   - Không cho phép kéo `duoFoldAngle < 175°` khi đang ở `detailTab === 'teardown'`; chế độ Teardown luôn mở phẳng bản lề trước khi bung trục Z để màn hình, pin kép và bo mạch không đâm xuyên nhau.
4. **Dynamic Contrast Invariant:**
   - Với mọi `IPhoneColorVariant` trong cả 47 model, unit test bắt buộc kiểm tra tỷ lệ tương phản `>= 4.5:1` cho `textPrimary` và `>= 3.0:1` cho `textSecondary` trên `stageBackgroundHex`.
5. **Viewport Simulator (`A + B`) Boundary Invariant:**
   - Khi chiều rộng màn hình thật `< 1024px` (hoặc thiết bị cảm ứng thuần không có hover chuột), `ViewportFrameShell` tự động khóa ở chế độ full-width responsive thật và **ẩn hoàn toàn** thanh nút `[Desktop | Tablet | Phone]` + `[Full screen]`.
   - Khi kích hoạt `Tablet` (`768×1024`) hoặc `Phone` (`390×844`) trên Desktop, khung giả lập tự scale vừa khít chiều cao cửa sổ trình duyệt để không tạo thanh cuộn kép khó chịu.
6. **Audio Context Safety:**
   - `TactileAudioEngine` khởi tạo `AudioContext` lười ở lần tương tác đầu tiên; nếu trình duyệt chặn autoplay hoặc `isAudioEnabled === false`, mọi lệnh phát âm thanh đều return im lặng không ném lỗi.

---

### 4.7. Implementation Order & Verification Criteria

#### Ordered Execution Milestones
1. **M1 — Project Bootstrap & Core Contracts:** Khởi tạo Next.js + Tailwind + Three.js/R3F + GSAP + Zustand + Vitest + Playwright; tạo `src/types/*`, `src/lib/*`, `src/store/useShowcaseStore.ts`, `src/i18n/*`, `src/audio/tactileAudio.ts`.
2. **M2 — Complete 47-Model Data Catalog & Contrast Matrix:** Hoàn thiện `src/data/iphones/*` đủ 47 model (iPhone 6 → iPhone Duo) với thông số đầy đủ, màu hero phổ biến, màu nền tương phản đạt chuẩn và cấu trúc 7–9 cụm linh kiện Teardown.
3. **M3 — 3D Parametric Engine & Lineup Stage:** Xây dựng `chassisBuilder.ts`, `duoFoldBuilder.ts`, `materials.ts`, `dispose.ts`, `LineupStage3D.tsx` (cửa sổ 5–7 máy ảo hóa theo cấu hình máy yếu/khỏe, hover trồi lên, lăn chuột chuyển máy, giữ chuột trái xoay máy giữa), và `LineupOverlayUI.tsx` (tên mờ trước/sau `< >`, chữ nền mờ, dải tên máy cuộn ngang 1 hàng sát đáy).
4. **M4 — Detail View (`Kiểu A`) & Teardown Mode:** Xây dựng `DetailStage3D.tsx`, `teardownBuilder.ts`, `DetailSplitView.tsx`, `SpecAccordionPanel.tsx`, `TeardownComponentPanel.tsx` (giữ góc xoay khi thả tay, nút Reset, đồng bộ nền/màn hình theo màu, gập mở Duo, bung lớp 0–100%, click soi linh kiện).
5. **M5 — Compare Mode & `A+B` Viewport Simulator:** Xây dựng `CompareStage3D.tsx`, `CompareView.tsx` (2 máy đúng tỷ lệ thật xoay độc lập, đổi màu/gập mở riêng, nút Differences Only), `ViewportFrameShell.tsx`, `TopHeaderBar.tsx`, URL sync.
6. **M6 — Full Verification Suite:** Chạy typecheck, build, unit tests và Playwright E2E trên các viewport Desktop / Tablet / Phone.

#### Verification Commands & Acceptance Criteria
- `npx tsc --noEmit` -> Exit code `0`, 0 lỗi kiểu dữ liệu.
- `npm run lint` -> Exit code `0`.
- `npx vitest run` -> Tất cả test trong `tests/unit/` pass (`47` model hợp lệ, thứ tự `order` 1..47 bắt đầu từ `iphone-6`, 100% bảng màu đạt WCAG AA `>= 4.5:1`, round-trip URL sync pass, tap-vs-drag pass, `detectAdaptiveGpuTier` & `AdaptiveQualityController` downgrade logic + `GeometryMaterialCache` LRU eviction pass).
- `npm run build` -> Build production Next.js thành công 100% (không lỗi SSR với Three.js).
- `npx playwright test` -> Pass toàn bộ luồng end-to-end (bao gồm kiểm tra không lỗi console/WebGL context loss, mượt khi cuộn qua các máy ở mode CPU/GPU tiết kiệm):
  1. Mở trang ở `EN`, mặc định đứng ở `iPhone 6`, lăn chuột & bấm dải tên đáy nhảy tới `iPhone Duo`.
  2. Click máy mở `DetailSplitView`, xoay 3D thả tay giữ nguyên góc, đổi màu kiểm tra nền sân khấu đổi theo, chuyển sang `VI` kiểm tra song ngữ.
  3. Mở tab `Teardown`, xác nhận bảng chọn màu ẩn đi, kéo slider `0% -> 100%`, click 1 linh kiện hiện thông số riêng rồi bấm quay lại.
  4. Mở `CompareView`, chọn 2 máy, kiểm tra xoay độc lập, đổi màu từng máy và toggle `Differences Only`.
  5. Kiểm tra thanh `[Desktop | Tablet | Phone]` trên viewport `1440×900` và kiểm tra thanh này tự ẩn trên viewport `390×844`.
