import { Controller, Get } from '@nestjs/common';

import { Public } from '../common/public.decorator.js';

const L = (en: string, vi: string) => ({ en, vi });

/** Dữ liệu tĩnh dùng chung: thành phố, danh mục, sở thích, khoảng giá, thông tin liên hệ. */
export const META = {
  categories: ['sports', 'music', 'food', 'art'],
  cities: [
    { id: 'hanoi', name: L('Hanoi', 'Hà Nội') },
    { id: 'hcm', name: L('Ho Chi Minh City', 'TP. Hồ Chí Minh') },
    { id: 'danang', name: L('Da Nang', 'Đà Nẵng') },
    { id: 'haiphong', name: L('Hai Phong', 'Hải Phòng') },
    { id: 'cantho', name: L('Can Tho', 'Cần Thơ') },
    { id: 'hue', name: L('Hue', 'Huế') },
    { id: 'nhatrang', name: L('Nha Trang', 'Nha Trang') },
  ],
  interests: ['Games Online', 'Concert', 'Music', 'Art', 'Movie', 'Others', 'Sports', 'Food', 'Travel', 'Technology', 'Fashion', 'Photography'],
  price: { max: 2_000_000, step: 50_000 },
  contact: {
    email: 'support@eventhub.vn',
    phone: '1900 6868',
    address: L('Bitexco Tower, District 1', 'Tòa nhà Bitexco, Quận 1'),
    city: L('Ho Chi Minh City', 'TP. Hồ Chí Minh'),
  },
};

@Public()
@Controller()
export class MetaController {
  @Get('health')
  health() {
    return { ok: true, time: new Date().toISOString() };
  }

  @Get('meta')
  meta() {
    return META;
  }
}
