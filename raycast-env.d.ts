/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `douban` command */
  export type Douban = ExtensionPreferences & {}
  /** Preferences accessible in the `howlongtobeat` command */
  export type Howlongtobeat = ExtensionPreferences & {}
  /** Preferences accessible in the `youdao` command */
  export type Youdao = ExtensionPreferences & {}
  /** Preferences accessible in the `xiaohongshu` command */
  export type Xiaohongshu = ExtensionPreferences & {}
  /** Preferences accessible in the `alipan` command */
  export type Alipan = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `douban` command */
  export type Douban = {}
  /** Arguments passed to the `howlongtobeat` command */
  export type Howlongtobeat = {}
  /** Arguments passed to the `youdao` command */
  export type Youdao = {}
  /** Arguments passed to the `xiaohongshu` command */
  export type Xiaohongshu = {
  /** 搜索笔记或穿搭、攻略 */
  "query": string
}
  /** Arguments passed to the `alipan` command */
  export type Alipan = {
  /** 搜索云盘资源 */
  "query": string
}
}

