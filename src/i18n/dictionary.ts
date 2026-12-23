import type { BilingualText } from '@/types/iphone';

export const APPLE_TECH_GLOSSES: Record<string, BilingualText> = {
  'Dynamic Island': {
    en: 'Interactive pill cutout for alerts and Live Activities',
    vi: 'Khu vực tương tác hiển thị thông báo và Hoạt động trực tiếp',
  },
  ProMotion: {
    en: 'Adaptive 1–120Hz variable refresh rate display',
    vi: 'Màn hình tần số quét thích ứng 1–120Hz siêu mượt',
  },
  MagSafe: {
    en: 'Magnetic wireless charging and accessory alignment ring',
    vi: 'Vòng nam châm căn chỉnh sạc không dây và phụ kiện',
  },
  'Ceramic Shield': {
    en: 'Nano-ceramic infused toughened front cover glass',
    vi: 'Mặt kính trước pha tinh thể gốm nano siêu bền',
  },
  'Taptic Engine': {
    en: 'Linear resonant actuator for crisp haptic feedback',
    vi: 'Bộ rung tuyến tính cho phản hồi xúc giác tinh tế',
  },
  'Face ID': {
    en: 'TrueDepth infrared 3D facial authentication system',
    vi: 'Công nghệ nhận diện khuôn mặt 3D bằng cụm cảm biến TrueDepth',
  },
  'Touch ID': {
    en: 'Capacitive fingerprint biometric authentication sensor',
    vi: 'Cảm biến vân tay bảo mật tích hợp',
  },
  'True Tone': {
    en: 'Ambient-light color temperature balancing for the display',
    vi: 'Tự động điều chỉnh nhiệt độ màu theo ánh sáng xung quanh',
  },
  'Action Button': {
    en: 'Customizable side button replacing the Ring/Silent switch',
    vi: 'Nút Tác vụ tùy chỉnh thay thế cần gạt Chuông/Im lặng',
  },
  'Camera Control': {
    en: 'Pressure- and swipe-sensitive sapphire camera shutter control',
    vi: 'Phím cảm ứng lực phủ sapphire điều khiển camera',
  },
};

export function localizeVideoPlayback(raw: string, locale: 'en' | 'vi'): string {
  if (locale !== 'vi') return raw;
  return raw
    .replace(/^Up to\b/i, 'Lên đến')
    .replace(/\(\s*outer\s*\)/gi, '(màn ngoài)')
    .replace(/\(\s*inner\s*\)/gi, '(màn trong)')
    .replace(/\b(?:hours|hrs|hr)\b/gi, 'giờ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DICTIONARY = {
  en: {
    // Brand & Shell
    brandTitle: 'iPhone Archive',
    brandSubtitle: '3D Hardware Showcase',
    navLineup: 'Lineup',
    navCompare: 'Compare',
    navHomeSoon: 'Home',
    viewportDesktop: 'Desktop',
    viewportTablet: 'Tablet',
    viewportPhone: 'Phone',
    viewportFullscreen: 'Full screen',
    viewportExitFullscreen: 'Exit full screen',
    audioOn: 'Sound on',
    audioOff: 'Sound off',
    langSwitchLabel: 'Language',

    // Lineup Stage
    lineupScrollHint: 'Scroll or drag to browse · Drag center device to rotate · Click to inspect',
    lineupTouchHint: 'Swipe to browse · Tap to inspect',
    lineupOpenDetail: 'Inspect',
    lineupPrev: 'Previous model',
    lineupNext: 'Next model',
    lineupModelStripAria: 'iPhone model selector strip',
    lineupFoldedBadge: 'V-Fold 118°',

    // Detail View (Kiểu A)
    backToLineup: 'Back to Lineup',
    addToCompare: '+ Compare',
    tabExterior: 'Exterior',
    tabTeardown: 'Teardown',
    resetView: 'Reset View',
    finishLabel: 'Finish',
    foldAngleLabel: 'Fold Angle',
    foldClosed: 'Closed',
    foldVShape: 'V-Fold',
    foldOpen: 'Open',
    foldedDimensionsBadge: 'Folded Dimensions',
    unfoldedDimensionsBadge: 'Unfolded Dimensions',
    outerDisplayBadge: 'Outer 5.4" Display',
    innerDisplayBadge: 'Inner 7.6" Display',
    detailOrbitHint: 'Drag to orbit 360° · Scroll to zoom',

    // Bento Highlights (Phase 1.5)
    bentoChip: 'Chip',
    bentoDisplay: 'Display',
    bentoCamera: 'Camera',
    bentoBattery: 'Battery',
    bentoSize: 'Dimensions',

    // Teardown Mode
    explodeLabel: 'Explode',
    expandAll: 'Expand All',
    collapseAll: 'Collapse',
    teardownHint: 'Hover a component to identify · Click to inspect specs',
    teardownFlatLockNotice: 'Hinge locked flat at 180° during teardown to prevent clipping.',
    backToDeviceSpecs: '← Back to Device Specs',
    componentSpecsHeading: 'Component Specifications',
    componentLayerLabel: 'Layer',

    // Spec Groups
    specGroupDimensions: 'Dimensions & Build',
    specGroupDisplay: 'Display',
    specGroupPerformance: 'Chip & Memory',
    specGroupCamera: 'Camera System',
    specGroupBatteryConnectivity: 'Battery & Connectivity',
    specDimensions: 'Dimensions',
    specFoldedDimensions: 'Folded Dimensions',
    specUnfoldedDimensions: 'Unfolded Dimensions',
    specWeight: 'Weight',
    specFrameMaterial: 'Frame Material',
    specWaterResistance: 'Water Resistance',
    specPanel: 'Panel',
    specScreenSize: 'Size',
    specOuterScreen: 'Outer Display',
    specResolution: 'Resolution',
    specDensity: 'Pixel Density',
    specRefreshRate: 'Refresh Rate',
    specPeakBrightness: 'Peak Brightness',
    specCutout: 'Front Cutout',
    specChip: 'Chip',
    specProcess: 'Process Node',
    specCpu: 'CPU',
    specGpu: 'GPU',
    specNeuralEngine: 'Neural Engine',
    specRam: 'Memory (RAM)',
    specStorage: 'Storage Options',
    specRearCameras: 'Rear Cameras',
    specFrontCamera: 'Front Camera',
    specVideo: 'Video Recording',
    specBatteryCapacity: 'Battery Capacity',
    specBatteryArchitecture: 'Battery Layout',
    specVideoPlayback: 'Video Playback',
    specWiredCharging: 'Wired Charging',
    specWirelessCharging: 'Wireless Charging',
    specPort: 'Port',
    specSim: 'SIM',
    specCellular: 'Cellular',
    specWifiBt: 'Wi-Fi / Bluetooth',
    specBiometrics: 'Biometrics',
    specColors: 'Available Finishes',
    specReleaseYear: 'Release Year',

    // Compare Mode
    compareTitle: 'Compare iPhone Models',
    compareSubtitle: 'Side-by-side at true millimeter scale. Drag each device independently to rotate.',
    compareSlotLeft: 'Device 1',
    compareSlotRight: 'Device 2',
    compareSwap: 'Swap',
    compareResetAngles: 'Reset Angles',
    differencesOnly: 'Differences Only',
    noDifferencesMessage: 'No differences detected between the selected configurations.',
    compareScaleBadge: '1:1 True Scale Ratio',
    compareDragHint: 'Drag left or right device independently',
    compareSpecColumn: 'Specification',

    // Cutout & Battery Labels
    cutoutBezelHome: 'Bezel + Touch ID Home Button',
    cutoutNotch: 'TrueDepth Notch',
    cutoutDynamicIsland: 'Dynamic Island',
    cutoutUnderDisplay: 'Under-Display Camera Hole',
    batteryStraight: 'Single Rectangular Cell',
    batteryLShaped: 'L-Shaped Cell',
    batteryDualSplit: 'Dual-Cell Split Pack',
    waterNone: 'None',

    // Errors / Fallback
    loading3D: 'Preparing 3D studio stage...',
    webglUnavailable: 'WebGL is unavailable on this device. Showing specifications only.',
    close: 'Close',
  },
  vi: {
    // Brand & Shell
    brandTitle: 'Bộ Sưu Tập iPhone',
    brandSubtitle: 'Không Gian Phần Cứng 3D',
    navLineup: 'Dòng máy',
    navCompare: 'So sánh',
    navHomeSoon: 'Trang chủ',
    viewportDesktop: 'Máy tính',
    viewportTablet: 'Máy tính bảng',
    viewportPhone: 'Điện thoại',
    viewportFullscreen: 'Toàn màn hình',
    viewportExitFullscreen: 'Thoát toàn màn hình',
    audioOn: 'Bật âm thanh',
    audioOff: 'Tắt âm thanh',
    langSwitchLabel: 'Ngôn ngữ',

    // Lineup Stage
    lineupScrollHint: 'Cuộn hoặc kéo để duyệt dòng máy · Kéo máy ở giữa để xoay · Nhấn để xem chi tiết',
    lineupTouchHint: 'Vuốt ngang để chuyển máy · Chạm để xem chi tiết',
    lineupOpenDetail: 'Khám phá',
    lineupPrev: 'Mẫu trước',
    lineupNext: 'Mẫu tiếp theo',
    lineupModelStripAria: 'Thanh chọn nhanh các thế hệ iPhone',
    lineupFoldedBadge: 'Gập mở chữ V',

    // Detail View (Kiểu A)
    backToLineup: '← Danh sách',
    addToCompare: '+ So sánh',
    tabExterior: 'Ngoại quan',
    tabTeardown: 'Cấu tạo trong',
    resetView: 'Đặt lại góc nhìn',
    finishLabel: 'Màu sắc',
    foldAngleLabel: 'Góc gập mở',
    foldClosed: 'Gập kín',
    foldVShape: 'Chữ V',
    foldOpen: 'Mở phẳng',
    foldedDimensionsBadge: 'Kích thước khi gập',
    unfoldedDimensionsBadge: 'Kích thước khi mở',
    outerDisplayBadge: 'Màn hình ngoài 5.4"',
    innerDisplayBadge: 'Màn hình trong 7.6"',
    detailOrbitHint: 'Kéo để xoay 360° · Cuộn để thu phóng',

    // Bento Highlights (Phase 1.5)
    bentoChip: 'Chip',
    bentoDisplay: 'Màn hình',
    bentoCamera: 'Camera',
    bentoBattery: 'Pin & Sạc',
    bentoSize: 'Kích thước',

    // Teardown Mode
    explodeLabel: 'Độ tách lớp',
    expandAll: 'Tách toàn bộ',
    collapseAll: 'Thu gọn',
    teardownHint: 'Di chuột qua linh kiện để nhận diện · Nhấn để xem thông số',
    teardownFlatLockNotice: 'Màn hình mở phẳng hoàn toàn để quan sát rõ toàn bộ linh kiện bên trong.',
    backToDeviceSpecs: '← Quay lại thông số máy',
    componentSpecsHeading: 'Thông số linh kiện',
    componentLayerLabel: 'Tầng',

    // Spec Groups
    specGroupDimensions: 'Thiết kế & Kích thước',
    specGroupDisplay: 'Màn hình',
    specGroupPerformance: 'Chip & Bộ nhớ',
    specGroupCamera: 'Hệ thống Camera',
    specGroupBatteryConnectivity: 'Pin & Kết nối',
    specDimensions: 'Kích thước',
    specFoldedDimensions: 'Kích thước khi gập',
    specUnfoldedDimensions: 'Kích thước khi mở',
    specWeight: 'Trọng lượng',
    specFrameMaterial: 'Chất liệu khung viền',
    specWaterResistance: 'Chuẩn kháng nước, bụi',
    specPanel: 'Tấm nền',
    specScreenSize: 'Kích thước màn hình',
    specOuterScreen: 'Màn hình ngoài',
    specResolution: 'Độ phân giải',
    specDensity: 'Mật độ điểm ảnh',
    specRefreshRate: 'Tần số quét',
    specPeakBrightness: 'Độ sáng tối đa',
    specCutout: 'Thiết kế mặt trước',
    specChip: 'Chip',
    specProcess: 'Tiến trình sản xuất',
    specCpu: 'CPU',
    specGpu: 'GPU',
    specNeuralEngine: 'Neural Engine',
    specRam: 'RAM',
    specStorage: 'Dung lượng lưu trữ',
    specRearCameras: 'Camera sau',
    specFrontCamera: 'Camera trước',
    specVideo: 'Quay video',
    specBatteryCapacity: 'Dung lượng pin',
    specBatteryArchitecture: 'Cấu trúc pin',
    specVideoPlayback: 'Thời lượng phát video',
    specWiredCharging: 'Sạc có dây',
    specWirelessCharging: 'Sạc không dây',
    specPort: 'Cổng kết nối',
    specSim: 'SIM',
    specCellular: 'Mạng di động',
    specWifiBt: 'Wi-Fi / Bluetooth',
    specBiometrics: 'Sinh trắc học',
    specColors: 'Phiên bản màu',
    specReleaseYear: 'Năm ra mắt',

    // Compare Mode
    compareTitle: 'So Sánh Các Thế Hệ iPhone',
    compareSubtitle: 'Đặt cạnh nhau theo đúng tỷ lệ milimet thực tế. Kéo từng máy để xoay độc lập.',
    compareSlotLeft: 'Thiết bị 1',
    compareSlotRight: 'Thiết bị 2',
    compareSwap: 'Đổi chỗ',
    compareResetAngles: 'Đặt lại góc',
    differencesOnly: 'Chỉ hiện điểm khác biệt',
    noDifferencesMessage: 'Hai cấu hình đang chọn có thông số hoàn toàn giống nhau.',
    compareScaleBadge: 'Tỷ lệ thực 1:1',
    compareDragHint: 'Kéo xoay độc lập từng thiết bị',
    compareSpecColumn: 'Thông số',

    // Cutout & Battery Labels
    cutoutBezelHome: 'Viền cổ điển & nút Home Touch ID',
    cutoutNotch: 'Cụm cảm biến TrueDepth (Tai thỏ)',
    cutoutDynamicIsland: 'Dynamic Island',
    cutoutUnderDisplay: 'Camera ẩn dưới màn hình',
    batteryStraight: 'Pin chữ nhật đơn',
    batteryLShaped: 'Pin chữ L',
    batteryDualSplit: 'Pin kép tách đôi',
    waterNone: 'Không có chuẩn kháng nước',

    // Errors / Fallback
    loading3D: 'Đang chuẩn bị sân khấu 3D...',
    webglUnavailable: 'Thiết bị chưa hỗ trợ WebGL. Đang hiển thị bảng thông số kỹ thuật.',
    close: 'Đóng',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY.en;
