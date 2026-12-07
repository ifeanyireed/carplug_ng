"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_LANDING_CONFIG,
  LandingConfig,
} from "@/data/landingConfig";
import { fetchLandingConfig } from "@/services/api";

let cachedConfig: LandingConfig | null = null;
let inflightPromise: Promise<LandingConfig> | null = null;
const listeners = new Set<(cfg: LandingConfig) => void>();

export function setLandingConfigCache(cfg: LandingConfig) {
  cachedConfig = cfg;
  listeners.forEach((cb) => cb(cfg));
}

export function useLandingConfig(): LandingConfig {
  const [config, setConfig] = useState<LandingConfig>(
    () => cachedConfig || DEFAULT_LANDING_CONFIG
  );

  useEffect(() => {
    listeners.add(setConfig);

    if (!cachedConfig) {
      if (!inflightPromise) {
        inflightPromise = fetchLandingConfig().finally(() => {
          inflightPromise = null;
        });
      }
      inflightPromise.then((cfg) => {
        cachedConfig = cfg;
        listeners.forEach((cb) => cb(cfg));
      });
    }

    return () => {
      listeners.delete(setConfig);
    };
  }, []);

  return config;
}
