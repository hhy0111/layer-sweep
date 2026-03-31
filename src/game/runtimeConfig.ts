import { Capacitor } from '@capacitor/core';

const isNativePlatform = Capacitor.isNativePlatform();

export const IS_NATIVE_ANDROID_RUNTIME = isNativePlatform && Capacitor.getPlatform() === 'android';
export const IS_SHIPPING_NATIVE_BUILD = IS_NATIVE_ANDROID_RUNTIME && import.meta.env.PROD;
export const ENABLE_INTERNAL_DEBUG_TOOLS = !IS_SHIPPING_NATIVE_BUILD;
export const ENABLE_AD_TESTING_TOOLS = !IS_SHIPPING_NATIVE_BUILD;
export const ENABLE_NATIVE_BILLING_SIMULATION = !IS_SHIPPING_NATIVE_BUILD;
export const ENABLE_WEB_AUTOMATION_HOOKS = !IS_NATIVE_ANDROID_RUNTIME;
export const SHOW_KEYBOARD_CONTROL_HINTS = !IS_SHIPPING_NATIVE_BUILD;
