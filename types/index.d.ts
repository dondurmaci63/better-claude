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
}

declare module 'claude-code' {
  interface PluginState {
    'token-yardimcisi': {
      sayac: TySayac
      ekran: TyEkran
    }
  }
}
