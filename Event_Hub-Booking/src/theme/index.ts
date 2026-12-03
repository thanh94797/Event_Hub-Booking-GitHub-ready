import { TextStyle } from 'react-native';

import { fontFamily } from './fonts';

/** Bảng màu lấy đúng từ Color Styles trong file Figma EventHub. */
export const colors = {
  primary: '#5669FF', // Color/ Primary/ Blue
  primaryDeep: '#4A43EC', // header Home
  primaryCircle: '#3D56F0', // vòng tròn mũi tên trong nút
  filterPill: '#5D56F3',
  cyan: '#00F8FF', // Color/Primary/ Cyan- Secondary
  title: '#120D26', // Color/ Typography/ Title
  sub: '#747688', // Color/ Typography/ Sub-Color
  paragraph: '#3C3E56', // Color/ Typography/ Paragraph
  dark: '#060518',
  border: '#E4DFDF',
  borderLight: '#E5E5E5',
  borderSoft: '#EEEEEE',
  iconStroke: '#807A7A',
  orText: '#9D9898',
  logoText: '#37364A',
  going: '#3F38DD',
  white: '#FFFFFF',
  sheetBg: '#F6F7FB',
  red: '#EB5757',
  star: '#FBBE47',
  // danh mục
  sports: '#F0635A',
  music: '#F59762',
  food: '#29D697',
  art: '#46CDFB',
} as const;

type Weight = '300' | '400' | '500' | '700';

const t = (size: number, lineHeight: number, weight: Weight = '400', extra: TextStyle = {}): TextStyle => ({
  fontFamily: fontFamily(weight),
  fontSize: size,
  lineHeight,
  color: colors.title,
  ...extra,
});

/** Text Styles của Figma (Airbnb Cereal App). */
export const type = {
  h1Bold: t(18, 25), // H1- Eventhub- Bold (dùng cho tiêu đề thẻ tìm kiếm)
  h2: t(35, 46), // H2- Eventhub
  h4: t(24, 31), // H4- Eventhub
  h4Medium: t(24, 31, '500'),
  h5: t(22, 34, '500'), // H5- Eventhub
  title1: t(18, 34, '500'), // Title 1- Eventhub
  title2: t(16, 34, '500'), // Title 2- Eventhub
  title3: t(15, 20, '500'), // Title 3- Eventhub
  mainBody: t(16, 25), // Main Body
  body2: t(15, 25), // Body 2
  body3: t(14, 23), // Body 3
  subTitle1: t(13, 17), // SubTitle 1
  subTitle1Cap: t(12, 16, '400', { textTransform: 'uppercase' }), // SubTitle 1- CAP
  subTitle2: t(12, 16), // SubTitle 2
  button: t(16, 21, '400', { textTransform: 'uppercase', letterSpacing: 1, color: colors.white }),
};

/** Shadow Styles của Figma (chuỗi CSS, React Native hỗ trợ boxShadow). */
export const shadows = {
  button: '0px 10px 35px rgba(111, 126, 201, 0.25)', // Shadow/ Primary/ Button
  whiteButton: '15px 0px 30px rgba(211, 212, 226, 0.25)',
  card: '0px 8px 30px rgba(80, 85, 136, 0.06)',
  cardSearch: '0px 8px 25px rgba(83, 89, 144, 0.07)',
  cardList: '0px 10px 35px rgba(87, 92, 138, 0.06)',
  chip: '0px 6px 20px rgba(46, 46, 79, 0.12)',
  fab: '0px 8px 20px rgba(74, 67, 236, 0.25)',
  tabBar: '0px -3px 8px rgba(157, 178, 214, 0.13)',
  going: '0px 20px 20px rgba(90, 90, 90, 0.1)',
  mapCard: '0px 16px 32px rgba(73, 62, 131, 0.124)',
  mapBox: '0px 40px 60px rgba(211, 209, 216, 0.5)',
  mapChip: '0px 2.1px 4.3px rgba(173, 175, 187, 0.3)',
  filterActive: '0px 8.67px 21.68px rgba(86, 105, 255, 0.25)',
  bell: '0px 14px 35px rgba(53, 72, 110, 0.057)',
};

export { fontFamily };
