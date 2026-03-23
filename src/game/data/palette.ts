export interface PaletteToken {
  fill: number;
  accent: number;
  shadow: number;
  outline: number;
}

export const paletteMap: Record<string, PaletteToken> = {
  sky: { fill: 0x89b9d6, accent: 0xf6f1e8, shadow: 0x5b7786, outline: 0x45616f },
  ivory: { fill: 0xf1ece0, accent: 0x89cbb7, shadow: 0xc3b9a8, outline: 0xd5c9b6 },
  coral: { fill: 0xe99680, accent: 0xf5efe6, shadow: 0xb96d5f, outline: 0xbe7766 },
  wood: { fill: 0xc78f56, accent: 0xe8d4b2, shadow: 0x8d5c34, outline: 0x7c4b2a },
  sage: { fill: 0x9ab49d, accent: 0xece6d8, shadow: 0x697d68, outline: 0x647863 },
  teal: { fill: 0x81b8b2, accent: 0xf4f1e7, shadow: 0x5e7f7b, outline: 0x4c6d69 },
  glass: { fill: 0xcfe0da, accent: 0xffffff, shadow: 0x92a9a1, outline: 0x8aa49b },
  amber: { fill: 0xe0b36f, accent: 0xf6e9cb, shadow: 0xa37542, outline: 0x9f7141 },
  tin: { fill: 0xc86c61, accent: 0xf3e4da, shadow: 0x874644, outline: 0x82403e },
  navy: { fill: 0x5f7895, accent: 0xf0eadc, shadow: 0x405266, outline: 0x3b4c5e },
  mustard: { fill: 0xd4ab52, accent: 0xf3e8cb, shadow: 0x94712f, outline: 0x8a6827 },
  metal: { fill: 0x8fb4bb, accent: 0xeaf3f5, shadow: 0x5f7a80, outline: 0x566d73 },
  grayblue: { fill: 0xa6b3bf, accent: 0xf4f2ee, shadow: 0x69717a, outline: 0x66727e },
  white: { fill: 0xe9eef1, accent: 0xffffff, shadow: 0xb4bec7, outline: 0xa0adb6 },
  brass: { fill: 0xd2b36b, accent: 0xf8edd1, shadow: 0x916f39, outline: 0x866432 },
  terracotta: { fill: 0xc98473, accent: 0xf1e8e0, shadow: 0x8c584e, outline: 0x814e47 },
  kraft: { fill: 0xd5b98e, accent: 0xefdfc0, shadow: 0x9a7b4e, outline: 0x8f7149 },
  olive: { fill: 0x92a16d, accent: 0xeff0de, shadow: 0x627048, outline: 0x596540 },
  cream: { fill: 0xf0eadc, accent: 0xffffff, shadow: 0xc4b8a6, outline: 0xb5aa99 },
  aqua: { fill: 0x85d2d7, accent: 0xf0fffd, shadow: 0x589aa2, outline: 0x4f8d94 },
  copper: { fill: 0xc78463, accent: 0xf2dccd, shadow: 0x864d38, outline: 0x7b4331 },
  moss: { fill: 0x9eab72, accent: 0xecf1d9, shadow: 0x68704a, outline: 0x5a6140 },
  pearl: { fill: 0xf2f1ec, accent: 0xffffff, shadow: 0xc3beb0, outline: 0xb2ad9e },
  clock: { fill: 0x85b2b7, accent: 0xf6f2e8, shadow: 0x59787d, outline: 0x4f6d72 },
  mint: { fill: 0x86c9b2, accent: 0xf5f8ed, shadow: 0x5d8977, outline: 0x547968 }
};
