import React, { memo } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { JsxAST, parse, SvgAst } from 'react-native-svg';

import { SvgName, svgs } from './svgs';

type Props = {
  name: SvgName;
  /** Kích thước hiển thị. Mặc định giữ nguyên kích thước trong Figma. */
  size?: number;
  width?: number;
  height?: number;
  /** Đổi toàn bộ màu fill/stroke (trừ trắng nếu keepWhite). */
  color?: string;
  /** Đổi màu cụ thể: { '#2C3550': '#5669FF' } */
  replace?: Record<string, string>;
  keepWhite?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Cache cây SVG đã parse: mỗi biến thể icon chỉ parse XML một lần trong suốt vòng đời app.
const astCache = new Map<string, JsxAST | null>();
const sizeCache = new Map<SvgName, { w: number; h: number }>();

function buildXml(name: SvgName, color?: string, replace?: Record<string, string>, keepWhite?: boolean) {
  let x: string = svgs[name];
  if (replace) {
    for (const [from, to] of Object.entries(replace)) x = x.split(from).join(to);
  }
  if (color) {
    x = x.replace(/(fill|stroke)="(#[0-9A-Fa-f]{3,8}|black|white)"/g, (all, attr, val) =>
      keepWhite && /^(white|#fff(fff)?)$/i.test(val) ? all : `${attr}="${color}"`,
    );
  }
  return x;
}

function getAst(name: SvgName, color?: string, replace?: Record<string, string>, keepWhite?: boolean) {
  const key = `${name}|${color ?? ''}|${replace ? JSON.stringify(replace) : ''}|${keepWhite ? 1 : 0}`;
  let ast = astCache.get(key);
  if (ast === undefined) {
    ast = parse(buildXml(name, color, replace, keepWhite));
    astCache.set(key, ast);
  }
  return ast;
}

function baseSize(name: SvgName) {
  let s = sizeCache.get(name);
  if (!s) {
    const m = svgs[name].match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/);
    s = m ? { w: parseFloat(m[1]), h: parseFloat(m[2]) } : { w: 24, h: 24 };
    sizeCache.set(name, s);
  }
  return s;
}

/** Icon/logo vector cắt trực tiếp từ SVG xuất từ Figma. */
function IconBase({ name, size, width, height, color, replace, keepWhite, style }: Props) {
  const ast = getAst(name, color, replace, keepWhite);
  const base = baseSize(name);
  const ratio = base.h / base.w;
  const w = width ?? size ?? base.w;
  const h = height ?? (size !== undefined ? size * ratio : width !== undefined ? width * ratio : base.h);
  return <SvgAst ast={ast} override={{ width: w, height: h, style }} />;
}

export const Icon = memo(IconBase);
export type { SvgName };
