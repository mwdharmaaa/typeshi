import type { TypeshiBridge } from '@shared/desktop';

declare global {
  interface Window {
    typeshi?: TypeshiBridge;
  }
}

export {};
