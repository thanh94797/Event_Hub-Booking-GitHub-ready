import type { SvgName } from '../../icons/Icon';
import type { Category, EventItem } from '../../types/models';

/** Ghim theo danh mục (giống Figma). */
export const PIN: Record<Category, SvgName> = { music: 'pin_music', food: 'pin_food', art: 'pin_art', sports: 'pin_sports' };

export interface EventMapProps {
  events: EventItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  /** id thành phố đang chọn (bộ lọc "Vị trí") làm vùng bản đồ ban đầu */
  cityId?: string;
  /** Chừa chỗ cho ô tìm kiếm (trên) và thẻ sự kiện + thanh tab (dưới) để logo / nút bản đồ không bị che */
  topInset?: number;
  bottomInset?: number;
}

export interface EventMapHandle {
  /** Di chuyển tới một sự kiện */
  focus: (e: EventItem) => void;
  /** Về vị trí của tôi (xin quyền vị trí). Trả về false nếu không lấy được vị trí. */
  locate: () => Promise<boolean>;
}
