/* Aplica o tema escolhido antes da primeira pintura, para a página não abrir
   clara e piscar para escura. Arquivo à parte (e não <script> inline) porque
   a CSP do servidor não permite script inline. Sem escolha salva, vale a
   preferência do sistema (CSS prefers-color-scheme). */
try {
  var tema = localStorage.getItem('tema');
  if (tema === 'escuro' || tema === 'claro') {
    document.documentElement.setAttribute('data-theme', tema === 'escuro' ? 'dark' : 'light');
  }
} catch { /* armazenamento bloqueado: fica o tema do sistema */ }
