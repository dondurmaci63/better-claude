import { expect, test } from 'claude-code/testing'
import { komutTuru } from '../hooks/sayim'

test('yeni kısa komutlar ve eski adları aynı türde sayılır', () => {
  const ayni: [string, string, string][] = [
    ['sil x', 'kaldır x', 'kaldir'], ['geri', 'geri al', 'geri-al'], ['yorum 5 güzel', 'geri bildirim 5 güzel', 'bildirim'],
    ['aç rapor', 'rapor aç', 'rapor-ac'], ['kapat rapor', 'rapor kapat', 'rapor-kapat'], ['iptal 2', 'reddet 2', 'reddet'],
    ['liste', 'projelerim', 'projelerim'], ['kapat hafif', 'hafif kapat', 'hafif'], ['incele hafıza', 'hafıza', 'hafiza'],
    ['incele kod', 'sadeleştir', 'incele'], ['incele ekran', 'tasarım', 'incele'], ['kapat kullanılmayan', 'kullanılmayan', 'kullanilmayan'],
    ['liste genel', 'genel', 'genel'], ['devir proje', 'kopyala', 'kopyala'],
  ]
  for (const [yeni, eski, tur] of ayni) expect([yeni, komutTuru(yeni), komutTuru(eski)]).toEqual([yeni, tur, tur])
  expect(komutTuru('kapat vercel')).toBe('kapat')
  expect(komutTuru('aç vercel')).toBe('ac')
  expect(komutTuru('iptal')).toBe('iptal')
  expect(komutTuru('devir')).toBe('devir')
  expect(komutTuru('limit openrouter')).toBe('limit')
  expect(komutTuru('bul tasarım skilli')).toBe('bul')
})
