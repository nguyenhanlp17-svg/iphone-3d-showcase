import type {
  BatteryShapeType,
  BilingualText,
  TeardownComponentSpec,
} from '@/types/iphone';

export interface TeardownTemplateInput {
  displaySizeInches: number;
  displayPanel: BilingualText;
  displayRes: string;
  refreshRateHz: string;
  biometrics: 'Touch ID' | 'Face ID';
  frontCamera: BilingualText;
  rearCameraSummary: BilingualText;
  lensCountLabel: BilingualText;
  hasLiDAR?: boolean;
  chipName: string;
  processNm: string;
  ramGb: string;
  batteryMah: string;
  batteryShape: BatteryShapeType;
  portType: 'Lightning' | 'USB-C (USB 2.0)' | 'USB-C (USB 3.2 Gen 2)';
  hasWirelessCharging: boolean;
  hasMagSafe: boolean;
  hasQi2?: boolean;
  hasVaporChamber?: boolean;
  hasStereoSpeakers?: boolean;
  frameMaterial: BilingualText;
  backMaterial: BilingualText;
  waterResistance: string;
  isFoldable?: boolean;
  outerDisplaySummary?: BilingualText;
}

const bt = (en: string, vi: string): BilingualText => ({ en, vi });

function getBatteryShapeText(shape: BatteryShapeType): BilingualText {
  switch (shape) {
    case 'straight-bar':
      return bt('Single-cell rectangular pouch', 'Pin cell đơn hình chữ nhật');
    case 'l-shaped-single':
      return bt('L-shaped lithium-ion pack', 'Khối pin lithium-ion hình chữ L');
    case 'dual-cell-split':
      return bt('Dual-cell split architecture', 'Kiến trúc pin kép tách đôi');
  }
}

export function buildTeardownComponents(
  input: TeardownTemplateInput,
): TeardownComponentSpec[] {
  const components: TeardownComponentSpec[] = [];

  components.push({
    id: 'display-assembly',
    name: input.isFoldable
      ? bt('Dual OLED Display Assembly', 'Cụm màn hình OLED kép gập')
      : bt('Display Assembly', 'Cụm màn hình'),
    shortLabel: input.isFoldable
      ? bt('Displays', 'Màn hình kép')
      : bt('Display', 'Màn hình'),
    layerIndex: 0,
    summary: input.isFoldable
      ? bt(
          'Flexible LTPO OLED inner canvas paired with a rigid cover OLED panel, copper heat-dissipation backing, perimeter adhesive seal, and ribbon flex cables.',
          'Tấm nền LTPO OLED dẻo bên trong kết hợp màn hình ngoài kính cứng, lớp tản nhiệt đồng mặt sau, ron keo viền kháng nước và dải cáp đồng flex.',
        )
      : bt(
          'Front cover glass bonded to the display panel, capacitive touch layer, rear copper thermal sheet, perimeter adhesive gasket, and copper display flex ribbon.',
          'Kính mặt trước ép liền tấm nền hiển thị, lớp cảm ứng điện dung, tấm tản nhiệt đồng phía sau, ron keo viền kháng nước và cáp đồng flex kết nối bo mạch.',
        ),
    keySpecs: [
      {
        label: bt('Diagonal', 'Kích thước'),
        value: input.isFoldable
          ? bt(`${input.displaySizeInches}" inner`, `${input.displaySizeInches}" bên trong`)
          : bt(`${input.displaySizeInches}"`, `${input.displaySizeInches}"`),
      },
      {
        label: bt('Panel', 'Tấm nền'),
        value: input.displayPanel,
      },
      {
        label: bt('Resolution', 'Độ phân giải'),
        value: bt(input.displayRes, input.displayRes),
      },
      {
        label: bt('Refresh Rate', 'Tần số quét'),
        value: bt(input.refreshRateHz, input.refreshRateHz),
      },
      ...(input.outerDisplaySummary
        ? [{ label: bt('Cover Display', 'Màn hình ngoài'), value: input.outerDisplaySummary }]
        : []),
    ],
  });

  components.push({
    id: 'front-sensor-array',
    name:
      input.biometrics === 'Face ID'
        ? bt('TrueDepth & Face ID Array', 'Cụm cảm biến TrueDepth & Face ID')
        : bt('Front Camera & Touch ID Assembly', 'Cụm camera trước & Touch ID'),
    shortLabel:
      input.biometrics === 'Face ID'
        ? bt('Face ID Array', 'Cụm Face ID')
        : bt('Touch ID & Cam', 'Touch ID & Cam'),
    layerIndex: 1,
    summary:
      input.biometrics === 'Face ID'
        ? bt(
            'Infrared flood illuminator, dot projector, IR camera, ambient light sensor, stainless EMI retention bracket, and tri-point security screws.',
            'Cụm đèn chiếu hồng ngoại, máy chiếu điểm, camera IR, cảm biến ánh sáng môi trường, nẹp thép EMI giữ cáp và ốc ba cạnh (tri-point) cố định.',
          )
        : bt(
            'Sapphire-covered capacitive fingerprint sensor paired with the front FaceTime HD camera, earpiece flex ribbon, EMI shield plate, and tri-point screws.',
            'Cảm biến vân tay điện dung phủ sapphire kết hợp camera trước, cáp loa thoại flex, nẹp thép chống nhiễu EMI và ốc ba cạnh (tri-point).',
          ),
    keySpecs: [
      {
        label: bt('Biometrics', 'Sinh trắc học'),
        value: bt(input.biometrics, input.biometrics),
      },
      {
        label: bt('Front Optics', 'Camera trước'),
        value: input.frontCamera,
      },
      {
        label: bt('Sensors', 'Cảm biến'),
        value:
          input.biometrics === 'Face ID'
            ? bt('IR camera, flood illuminator, dot projector', 'Camera IR, đèn hồng ngoại, máy chiếu điểm')
            : bt('Capacitive Touch ID ring, proximity, ambient light', 'Vòng vân tay Touch ID, tiệm cận, ánh sáng'),
      },
    ],
  });

  components.push({
    id: 'battery-cell',
    name: bt('Lithium-Ion Battery Pack', 'Khối pin Lithium-Ion'),
    shortLabel: bt('Battery', 'Pin'),
    layerIndex: 2,
    summary: input.isFoldable
      ? bt(
          'Labeled dual-cell lithium-ion packs (mAh/Wh specs) distributed across both halves with stretch-release pull tabs and copper BMS flex connectors.',
          'Cặp cell pin lithium-ion in rõ thông số dung lượng (mAh/Wh) phân bổ đối xứng hai nửa thân máy, đi kèm keo kéo tháo pin và cáp đầu nối BMS đồng.',
        )
      : bt(
          'Labeled high-density lithium-ion pack printed with mAh/Wh ratings, secured by stretch-release adhesive pull tabs and a copper BMS flex cable.',
          'Khối pin lithium-ion mật độ cao in rõ thông số mAh/Wh, cố định bằng dải keo kéo chuyên dụng và cáp quản lý nguồn BMS bằng đồng.',
        ),
    keySpecs: [
      {
        label: bt('Capacity', 'Dung lượng'),
        value: bt(input.batteryMah, input.batteryMah),
      },
      {
        label: bt('Cell Topology', 'Cấu trúc cell'),
        value: getBatteryShapeText(input.batteryShape),
      },
      {
        label: bt('Fast Charge Interface', 'Giao tiếp sạc'),
        value: bt(input.portType, input.portType),
      },
    ],
  });

  components.push({
    id: 'logic-board-soc',
    name: bt('Main Logic Board & SoC', 'Bo mạch chủ & SoC'),
    shortLabel: bt('Logic Board', 'Bo mạch chủ'),
    layerIndex: 3,
    summary: input.hasVaporChamber
      ? bt(
          'Multi-layer traced PCB with SMD capacitors, EMI shield cans, laser-etched Apple Silicon SoC, unified RAM, NAND flash, flex headers, and a sealed copper vapor chamber.',
          'Bo mạch PCB in đường mạch đồng cùng tụ SMD, lồng chống nhiễu EMI, chip Apple Silicon khắc tên, RAM hợp nhất, bộ nhớ NAND, socket cáp flex và buồng hơi đồng tản nhiệt kín.',
        )
      : bt(
          'Multi-layer traced PCB integrating SMD capacitors, stainless EMI shields, laser-etched Apple Silicon SoC, RAM package, NAND storage, power IC, and cellular modem.',
          'Bo mạch PCB đa lớp in đường mạch đồng tích hợp tụ SMD, lồng thép chống nhiễu EMI, chip Apple Silicon khắc tên, gói RAM, NAND, IC nguồn và modem di động.',
        ),
    keySpecs: [
      {
        label: bt('Silicon', 'Vi xử lý'),
        value: bt(input.chipName, input.chipName),
      },
      {
        label: bt('Process Node', 'Tiến trình'),
        value: bt(input.processNm, input.processNm),
      },
      {
        label: bt('Memory', 'Bộ nhớ RAM'),
        value: bt(input.ramGb, input.ramGb),
      },
      ...(input.hasVaporChamber
        ? [{ label: bt('Thermal', 'Tản nhiệt'), value: bt('Vapor chamber + graphite layers', 'Buồng hơi + lớp graphite') }]
        : []),
    ],
  });

  components.push({
    id: 'rear-camera-module',
    name: bt('Rear Camera Module', 'Cụm camera sau'),
    shortLabel: bt('Rear Camera', 'Camera sau'),
    layerIndex: 4,
    summary: bt(
      'Precision-aligned multi-element optical stack inside a machined aluminum cage with OIS actuators, sapphire lens covers, True Tone flash, and triple-headed flex cables.',
      'Cụm thấu kính đa thành phần đặt trong khung nhôm gia công chính xác với bộ chống rung quang học OIS, mặt kính sapphire, đèn flash True Tone và cáp flex ba đầu cắm.',
    ),
    keySpecs: [
      {
        label: bt('Configuration', 'Cấu hình'),
        value: input.lensCountLabel,
      },
      {
        label: bt('Optics', 'Thông số ống kính'),
        value: input.rearCameraSummary,
      },
      ...(input.hasLiDAR
        ? [{ label: bt('Depth Scanner', 'Cảm biến chiều sâu'), value: bt('LiDAR dToF scanner', 'Cảm biến LiDAR dToF') }]
        : []),
    ],
  });

  components.push({
    id: 'taptic-speaker-module',
    name: bt('Taptic Engine & Acoustic Module', 'Taptic Engine & Cụm loa'),
    shortLabel: bt('Taptic / Speaker', 'Taptic & Loa'),
    layerIndex: 5,
    summary: bt(
      'Linear resonant actuator delivering crisp haptic feedback alongside the sealed bottom speaker enclosure and port flex.',
      'Động cơ rung tuyến tính cho phản hồi xúc giác sắc nét cùng hộp loa đáy kín khí và cụm cáp cổng sạc.',
    ),
    keySpecs: [
      {
        label: bt('Haptics', 'Rung xúc giác'),
        value: bt('Taptic Engine (linear actuator)', 'Taptic Engine (động cơ tuyến tính)'),
      },
      {
        label: bt('Audio', 'Âm thanh'),
        value: input.hasStereoSpeakers
          ? bt('Bottom acoustic box + stereo earpiece', 'Hộp loa đáy + loa thoại stereo')
          : bt('Mono bottom-firing speaker enclosure', 'Hộp loa đơn hướng đáy'),
      },
      {
        label: bt('I/O Port', 'Cổng kết nối'),
        value: bt(input.portType, input.portType),
      },
    ],
  });

  if (input.hasWirelessCharging) {
    components.push({
      id: 'charging-coil-magsafe',
      name: input.hasMagSafe
        ? bt('MagSafe Magnetic Array & Charging Coil', 'Vòng nam châm MagSafe & Cuộn sạc')
        : bt('Qi Wireless Charging Coil', 'Cuộn sạc không dây Qi'),
      shortLabel: input.hasMagSafe
        ? bt('MagSafe Coil', 'Cuộn MagSafe')
        : bt('Qi Coil', 'Cuộn Qi'),
      layerIndex: 6,
      summary: input.hasMagSafe
        ? bt(
            'Spiral copper inductive charging coil encircled by an 18-piece discrete neodymium MagSafe magnet ring, vertical alignment magnet, and NFC loop.',
            'Cuộn sạc cảm ứng đồng xoắn ốc bao quanh bởi vòng 18 viên nam châm neodymium MagSafe rời, nam châm căn chỉnh dọc và vòng ăng-ten NFC.',
          )
        : bt(
            'Flexible spiral copper inductive charging coil laminated beneath the rear glass panel with integrated NFC loop.',
            'Cuộn sạc cảm ứng đồng xoắn ốc mỏng đặt dưới mặt kính lưng, tích hợp vòng ăng-ten NFC.',
          ),
      keySpecs: [
        {
          label: bt('Standard', 'Chuẩn sạc'),
          value: input.hasQi2
            ? bt('MagSafe / Qi2 inductive', 'Cảm ứng MagSafe / Qi2')
            : input.hasMagSafe
              ? bt('MagSafe / Qi inductive', 'Cảm ứng MagSafe / Qi')
              : bt('Qi inductive wireless', 'Sạc cảm ứng Qi'),
        },
        {
          label: bt('Alignment', 'Căn chỉnh'),
          value: input.hasMagSafe
            ? bt('18-magnet ring + NFC coil', 'Vòng 18 nam châm + cuộn NFC')
            : bt('Coil pad only', 'Đệm cuộn cảm tiêu chuẩn'),
        },
      ],
    });
  }

  components.push({
    id: 'chassis-frame',
    name: input.isFoldable
      ? bt('Dual-Wing Titanium Chassis & Hinge', 'Khung titan hai cánh & Bản lề')
      : bt('Structural Chassis & Midframe', 'Khung sườn & Vỏ giữa'),
    shortLabel: input.isFoldable
      ? bt('Frame & Hinge', 'Khung & Bản lề')
      : bt('Chassis Frame', 'Khung sườn'),
    layerIndex: input.hasWirelessCharging ? 7 : 6,
    summary: input.isFoldable
      ? bt(
          'Precision multi-axis teardrop hinge linking two hollowed CNC-machined structural shells with internal flex-cable channels and twin bottom Pentalobe screws.',
          'Bản lề giọt nước đa trục liên kết hai khung sườn CNC khoét hốc bên trong, có rãnh dẫn cáp flex và cặp ốc đáy Pentalobe đặc trưng.',
        )
      : bt(
          'Hollowed CNC-machined perimeter rail with recessed internal pockets for battery and logic board, antenna bands, button domes, SIM slot, and twin bottom Pentalobe screws.',
          'Khung sườn CNC khoét hốc rỗng tối ưu không gian đặt pin và bo mạch, tích hợp dải ăng-ten, cụm nút bấm, khe SIM và cặp ốc đáy Pentalobe.',
        ),
    keySpecs: [
      {
        label: bt('Material', 'Vật liệu'),
        value: input.frameMaterial,
      },
      {
        label: bt('Ingress Rating', 'Kháng nước bụi'),
        value: bt(input.waterResistance, input.waterResistance),
      },
    ],
  });

  components.push({
    id: 'back-glass-assembly',
    name: input.hasWirelessCharging
      ? bt('Rear Glass & Camera Trim', 'Mặt kính lưng & Viền camera')
      : bt('Rear Enclosure Shell', 'Mặt lưng nguyên khối'),
    shortLabel: input.hasWirelessCharging
      ? bt('Back Glass', 'Kính lưng')
      : bt('Back Shell', 'Vỏ lưng'),
    layerIndex: input.hasWirelessCharging ? 8 : 7,
    summary: input.hasWirelessCharging
      ? bt(
          'Color-infused strengthened glass panel machined around the precision camera plateau and gasket seal.',
          'Tấm kính cường lực pha màu được gia công ôm khít cụm camera và ron đệm chống ẩm.',
        )
      : bt(
          'Anodized metal rear housing with integrated antenna break lines and sapphire-ring camera aperture.',
          'Vỏ lưng kim loại anodized tích hợp đường chia ăng-ten và vòng kính camera sapphire.',
        ),
    keySpecs: [
      {
        label: bt('Finish', 'Bề mặt'),
        value: input.backMaterial,
      },
      {
        label: bt('Wireless Pass-through', 'Truyền sạc không dây'),
        value: input.hasWirelessCharging
          ? bt('RF-transparent glass', 'Kính xuyên sóng RF')
          : bt('Not supported (metal shell)', 'Không hỗ trợ sạc không dây (vỏ kim loại)'),
      },
    ],
  });

  return components;
}
