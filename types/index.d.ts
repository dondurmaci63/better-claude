export type TySayac = {
  baglam: string
  limit: string
  uyari: string | null
}

export type TyEkran = {
  sekme: 'analiz' | 'projeler' | 'genel' | 'devir'
  mesaj: string | null
  mesgul: boolean
  surum: number
  /** Better-Claude'un yeni sürümü; yoksa null. */
  guncelleme: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'better-claude': {
      sayac: TySayac
      ekran: TyEkran
    }
  }
}
