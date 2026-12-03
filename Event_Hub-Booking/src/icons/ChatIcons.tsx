import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Bộ icon cho tính năng nhắn tin/gọi (Figma không có), vẽ theo phong cách
 * nét 1.5px bo tròn giống bộ Iconly/Light dùng trong thiết kế EventHub.
 */
export type ChatIconName =
  | 'phone' | 'video' | 'attach' | 'mic' | 'send' | 'play' | 'pause' | 'image' | 'camera' | 'file'
  | 'micOff' | 'speaker' | 'videoOff' | 'flip' | 'hangup' | 'check' | 'checks' | 'close' | 'reply'
  | 'copy' | 'trash' | 'plus' | 'search' | 'stop';

type Props = { name: ChatIconName; size?: number; color?: string; strokeWidth?: number };

export function ChatIcon({ name, size = 24, color = '#120D26', strokeWidth = 1.7 }: Props) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const filled = { fill: color };
  let body: React.ReactNode;
  switch (name) {
    case 'phone':
      body = <Path {...p} d="M5.2 3.5h3.1l1.9 4.6-2.3 1.5a11.6 11.6 0 0 0 6.5 6.5l1.5-2.3 4.6 1.9v3.1a1.9 1.9 0 0 1-2.1 1.9A17.1 17.1 0 0 1 3.3 5.6a1.9 1.9 0 0 1 1.9-2.1Z" />;
      break;
    case 'hangup':
      body = <Path {...p} d="M3 13.6c5-4.8 13-4.8 18 0l-1.9 2.6-3.6-1.2-.4-2.7a10.5 10.5 0 0 0-6.2 0l-.4 2.7-3.6 1.2L3 13.6Z" />;
      break;
    case 'video':
      body = (
        <>
          <Rect {...p} x={2.8} y={6.2} width={12.6} height={11.6} rx={2.6} />
          <Path {...p} d="m15.4 10.3 5.8-3.1v9.6l-5.8-3.1" />
        </>
      );
      break;
    case 'videoOff':
      body = (
        <>
          <Path {...p} d="M15.4 13.7v1.5a2.6 2.6 0 0 1-2.6 2.6H5.4a2.6 2.6 0 0 1-2.6-2.6V8.8a2.6 2.6 0 0 1 2.6-2.6h1.2M10.5 6.2h2.3a2.6 2.6 0 0 1 2.6 2.6v1.5l5.8-3.1v9.6" />
          <Path {...p} d="m3 3 18 18" />
        </>
      );
      break;
    case 'attach':
      body = <Path {...p} d="m20.6 11.6-8.3 8.3a5.2 5.2 0 0 1-7.4-7.4l8.6-8.6a3.4 3.4 0 0 1 4.9 4.9l-8.6 8.6a1.7 1.7 0 1 1-2.4-2.4l7.9-7.9" />;
      break;
    case 'mic':
      body = (
        <>
          <Rect {...p} x={8.8} y={2.8} width={6.4} height={11.6} rx={3.2} />
          <Path {...p} d="M5.2 11a6.8 6.8 0 0 0 13.6 0M12 17.8v3.4M8.6 21.2h6.8" />
        </>
      );
      break;
    case 'micOff':
      body = (
        <>
          <Path {...p} d="M15.2 10.2V6a3.2 3.2 0 0 0-6-1.5M8.8 9.6v1.6a3.2 3.2 0 0 0 5.2 2.5M18.8 11a6.8 6.8 0 0 1-.9 3.4M5.2 11a6.8 6.8 0 0 0 10.9 5.4M12 17.8v3.4M8.6 21.2h6.8" />
          <Path {...p} d="m3 3 18 18" />
        </>
      );
      break;
    case 'send':
      body = <Path {...filled} d="M3.4 10.1 19.6 3.3c1-.4 1.9.5 1.5 1.5l-6.8 16.2c-.4 1-1.9.9-2.2-.1l-1.6-5.9a1 1 0 0 0-.7-.7l-5.9-1.6c-1-.3-1.1-1.8-.1-2.2Z" />;
      break;
    case 'play':
      body = <Path {...filled} d="M7.5 4.6v14.8c0 .9 1 1.4 1.7.9l11-7.4c.6-.4.6-1.3 0-1.8l-11-7.4c-.7-.5-1.7 0-1.7.9Z" />;
      break;
    case 'pause':
      body = (
        <>
          <Rect {...filled} x={6} y={4.5} width={4} height={15} rx={1.4} />
          <Rect {...filled} x={14} y={4.5} width={4} height={15} rx={1.4} />
        </>
      );
      break;
    case 'stop':
      body = <Rect {...filled} x={6} y={6} width={12} height={12} rx={2.5} />;
      break;
    case 'image':
      body = (
        <>
          <Rect {...p} x={3} y={4.5} width={18} height={15} rx={3} />
          <Circle {...p} cx={8.6} cy={9.6} r={1.6} />
          <Path {...p} d="m21 15.6-4.6-4.6-8.9 8.5" />
        </>
      );
      break;
    case 'camera':
      body = (
        <>
          <Path {...p} d="M4.4 7.6h2.7l1.8-2.8h6.2l1.8 2.8h2.7a1.6 1.6 0 0 1 1.6 1.6v8.6a1.6 1.6 0 0 1-1.6 1.6H4.4a1.6 1.6 0 0 1-1.6-1.6V9.2a1.6 1.6 0 0 1 1.6-1.6Z" />
          <Circle {...p} cx={12} cy={13.2} r={3.4} />
        </>
      );
      break;
    case 'file':
      body = <Path {...p} d="M13.8 2.8H7.2a2.4 2.4 0 0 0-2.4 2.4v13.6a2.4 2.4 0 0 0 2.4 2.4h9.6a2.4 2.4 0 0 0 2.4-2.4V8.2l-5.4-5.4ZM13.8 2.8v5.4h5.4M8.6 13h6.8M8.6 16.6h4.4" />;
      break;
    case 'speaker':
      body = <Path {...p} d="M3.8 9.4h3.6l5-4v13.2l-5-4H3.8a1 1 0 0 1-1-1V10.4a1 1 0 0 1 1-1ZM16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a7.9 7.9 0 0 1 0 11.2" />;
      break;
    case 'flip':
      body = <Path {...p} d="M4.2 11.2a7.9 7.9 0 0 1 13.6-4.6M18.4 3.4v3.8h-3.8M19.8 12.8a7.9 7.9 0 0 1-13.6 4.6M5.6 20.6v-3.8h3.8" />;
      break;
    case 'check':
      body = <Path {...p} d="m5 12.6 4.4 4.4L19 7.4" />;
      break;
    case 'checks':
      body = <Path {...p} d="m2.6 12.8 4.2 4.2 9-9.4M11.6 16.4l.6.6 9.2-9.4" />;
      break;
    case 'close':
      body = <Path {...p} d="M6 6l12 12M18 6 6 18" />;
      break;
    case 'plus':
      body = <Path {...p} d="M12 5v14M5 12h14" />;
      break;
    case 'reply':
      body = <Path {...p} d="M9.6 6.4 4 11.6l5.6 5.2M4 11.6h9.8a6 6 0 0 1 6 6v.6" />;
      break;
    case 'copy':
      body = (
        <>
          <Rect {...p} x={8.4} y={8.4} width={12} height={12} rx={2.4} />
          <Path {...p} d="M15.6 8.4V6a2.4 2.4 0 0 0-2.4-2.4H6A2.4 2.4 0 0 0 3.6 6v7.2A2.4 2.4 0 0 0 6 15.6h2.4" />
        </>
      );
      break;
    case 'trash':
      body = <Path {...p} d="M4 6.6h16M9.6 6.6V4.8a1.2 1.2 0 0 1 1.2-1.2h2.4a1.2 1.2 0 0 1 1.2 1.2v1.8M6.4 6.6l.9 12.4a1.8 1.8 0 0 0 1.8 1.6h5.8a1.8 1.8 0 0 0 1.8-1.6l.9-12.4M10.2 10.8v5.6M13.8 10.8v5.6" />;
      break;
    case 'search':
      body = (
        <>
          <Circle {...p} cx={11} cy={11} r={7} />
          <Path {...p} d="m20.2 20.2-4.2-4.2" />
        </>
      );
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
