/** Toạ độ trung tâm các thành phố (id khớp CITIES trong mocks/data.ts), dùng làm vùng bản đồ ban đầu. */
export const CITY_CENTER: Record<string, { latitude: number; longitude: number }> = {
  hanoi: { latitude: 21.0285, longitude: 105.8542 },
  hcm: { latitude: 10.7769, longitude: 106.7009 },
  danang: { latitude: 16.0544, longitude: 108.2022 },
  haiphong: { latitude: 20.8449, longitude: 106.6881 },
  cantho: { latitude: 10.0452, longitude: 105.7469 },
  hue: { latitude: 16.4637, longitude: 107.5909 },
  nhatrang: { latitude: 12.2388, longitude: 109.1967 },
};

export const cityCenter = (id?: string | null) => CITY_CENTER[id ?? ''] ?? CITY_CENTER.hanoi;
