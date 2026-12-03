import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { LText } from '../types/models';
import type { Lang } from '../utils/format';
import { en } from './en';
import { Dict, vi } from './vi';

const KEY = 'eventhub-lang-v2';
const DICTS: Record<Lang, Dict> = { vi, en };

/** Ngôn ngữ mặc định của app. Người dùng đổi trong Cài đặt (được lưu lại). */
export const DEFAULT_LANG: Lang = 'en';

/** Lấy nội dung theo ngôn ngữ; chuỗi người dùng tự nhập được giữ nguyên. */
export const pick = (v: LText | undefined, lang: Lang): string => (v === undefined ? '' : typeof v === 'string' ? v : v[lang] ?? v.vi);

/** Gộp mọi bản dịch để tìm kiếm được bằng cả tiếng Việt lẫn tiếng Anh. */
export const searchable = (v: LText | undefined) => (v === undefined ? '' : typeof v === 'string' ? v : `${v.vi} ${v.en}`);

/** Thay {key} trong chuỗi bằng giá trị. */
export const fill = (template: string, params: Record<string, string | number> = {}) =>
  template.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));

/** Dịch khóa dạng 'errors.noAccount' (dùng cho kết quả trả về từ store). */
export const translateKey = (t: Dict, key: string, params?: Record<string, string | number>) => {
  const v = key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), t);
  return typeof v === 'string' ? fill(v, params) : key;
};

type Ctx = {
  lang: Lang;
  t: Dict;
  f: typeof fill;
  /** Dịch khóa i18n dạng chuỗi có dấu chấm */
  tk: (key: string, params?: Record<string, string | number>) => string;
  /** Hiển thị nội dung song ngữ theo ngôn ngữ đang chọn */
  l: (v: LText | undefined) => string;
  setLang: (l: Lang) => void;
};
const I18nCtx = createContext<Ctx>({ lang: DEFAULT_LANG, t: en, f: fill, tk: (k) => k, l: (v) => pick(v, DEFAULT_LANG), setLang: () => {} });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v === 'vi' || v === 'en') setLangState(v);
    });
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      lang,
      t: DICTS[lang],
      f: fill,
      tk: (k: string, p?: Record<string, string | number>) => translateKey(DICTS[lang], k, p),
      l: (v: LText | undefined) => pick(v, lang),
      setLang,
    }),
    [lang, setLang],
  );
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

/** const { t, f, lang } = useI18n(); t.home.upcoming; f(t.common.going, { n: 20 }) */
export const useI18n = () => useContext(I18nCtx);

export const LANGS: { key: Lang; label: string }[] = [
  { key: 'vi', label: 'Tiếng Việt' },
  { key: 'en', label: 'English' },
];
