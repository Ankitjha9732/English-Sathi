"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

interface LocalStorageOptions<T> {
  serialize?: (value: T) => string;
  deserialize?: (raw: string) => T | null;
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: LocalStorageOptions<T>
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const initialRef = useRef(initialValue);
  initialRef.current = initialValue;

  const parse = useCallback((raw: string): T | null => {
    const custom = optionsRef.current?.deserialize;
    if (custom) {
      try {
        return custom(raw);
      } catch {
        return null;
      }
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    setHydrated(false);
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const parsed = parse(raw);
        setValue(parsed !== null ? parsed : initialRef.current);
      } else {
        setValue(initialRef.current);
      }
    } catch {
      setValue(initialRef.current);
    }
    setHydrated(true);
  }, [key, parse]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const serializer = optionsRef.current?.serialize;
      window.localStorage.setItem(key, serializer ? serializer(value) : JSON.stringify(value));
    } catch {
      // localStorage unavailable — keep the in-memory value.
    }
  }, [hydrated, key, value]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key || event.newValue === null) return;
      const parsed = parse(event.newValue);
      if (parsed !== null) setValue(parsed);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, parse]);

  const setStoredValue = useCallback<Dispatch<SetStateAction<T>>>((next) => {
    setValue(next);
  }, []);

  return [value, setStoredValue];
}
