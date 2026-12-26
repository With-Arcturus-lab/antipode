/* Antipode 本番の設定。このファイルは本番リポジトリ（With-Arcturus-lab/antipode）にだけ置く。
   公開してよい値（URL と publishable key）だけを書く。secret の鍵は絶対に書かない。 */
window.ANTIPODE_ENV = Object.freeze({
  name: 'production',
  places: [{ host: 'with-arcturus-lab.github.io', path: '/antipode/' }],
  supabaseUrl: 'https://lpnbepjviuozdfauwlnf.supabase.co',
  supabaseKey: 'sb_publishable_vI0LgVZecpZsVFCrvCLvcA_Yb0nzwxK',
});
