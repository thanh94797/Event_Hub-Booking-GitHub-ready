import {
  DMSans_300Light,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';

/**
 * Font chữ của thiết kế là "Airbnb Cereal App" — font độc quyền, không được
 * phân phối công khai. Khi chưa có file font, app dùng DM Sans (dáng chữ hình
 * học gần giống nhất trên Google Fonts).
 *
 * Để dùng đúng Airbnb Cereal App:
 *   1. Chép AirbnbCereal_W_Lt.otf, _Bk.otf, _Md.otf, _Bd.otf vào assets/fonts/
 *   2. Đổi USE_CEREAL thành true và bỏ comment khối require bên dưới.
 */
export const USE_CEREAL = false;

const cereal: Record<string, number> = {
  // 'Cereal-300': require('../../assets/fonts/AirbnbCereal_W_Lt.otf'),
  // 'Cereal-400': require('../../assets/fonts/AirbnbCereal_W_Bk.otf'),
  // 'Cereal-500': require('../../assets/fonts/AirbnbCereal_W_Md.otf'),
  // 'Cereal-700': require('../../assets/fonts/AirbnbCereal_W_Bd.otf'),
};

const dmSans = {
  'Cereal-300': DMSans_300Light,
  'Cereal-400': DMSans_400Regular,
  'Cereal-500': DMSans_500Medium,
  'Cereal-700': DMSans_700Bold,
};

/** Bản đồ font truyền cho useFonts(). Tên family cố định nên đổi font không cần sửa UI. */
export const fontMap = USE_CEREAL ? cereal : dmSans;

export const fontFamily = (weight: '300' | '400' | '500' | '700' = '400') => `Cereal-${weight}`;
