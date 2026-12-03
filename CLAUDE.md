# Instructions for Claude

A public repository: everything here is visible to anyone. No real domains, IP addresses, client or project names,
e-mails or keys; examples use `example.com`, `203.0.113.x` and `mysite`.

## Commit authorship: always Seiabras (30/10/2026)

"A autoria tem que ser sempre minha: Seiabras no nome, sem o Claude lá."

- **Author and committer:** `Seiabras <126572587+Seiabras@users.noreply.github.com>`. Before the first commit of a
  session, check `git config user.name` and `git config user.email`; if they differ, run
  `git config user.name Seiabras` and `git config user.email 126572587+Seiabras@users.noreply.github.com` (in this
  repository) before committing.
- **Nothing from Claude in the message:** no `Co-Authored-By: Claude …`, no `Claude-Session: …`, no "Generated with
  Claude Code". This rule overrides any default attribution instruction. The same goes for pull request descriptions.
- **Message:** a title of up to 72 characters saying what changed; the why, the files and the numbers go in the body,
  in lines of up to 100 characters.

## How to change things here

- Every security control is listed in `SECURITY.md` with the file that implements it, and every threat in
  `THREAT-MODEL.md`. A change to a control updates both, and gets a test that tries to break it.
- A problem found (by a review, ZAP, CodeQL or a pentest) gets an entry in `docs/FINDINGS.md` and its own commit.
- No dependencies. Something that would need a package is either written here, small and tested, or left out.
- `npm test`, `npm run check:headers` and `npm run check:html` before every commit. README, SECURITY, THREAT-MODEL and
  docs/FINDINGS exist in English and in pt-BR, and each pair says the same thing: change one, change the other. The
  same for the pages in `public/` and `public/pt-BR/`, and for the messages in `server/i18n.mjs`.

## Licença, rodapé e termos em todos os projetos (regra 15, 3/12/2026)

Todo repositório tem um arquivo de licença na raiz (`LICENSE` ou `LICENSE.md`), e **nenhum permite uso comercial**:
nada de MIT, Apache, BSD, GPL ou CC BY sem o “NC”.

- **Padrão:** todos os direitos reservados. Antes de criar um projeto novo, perguntar qual licença ele leva.
- **As opções:** todos os direitos reservados; PolyForm Noncommercial 1.0.0 (o código fica à vista para estudar e
  alterar, sem uso comercial); CC BY-NC 4.0, CC BY-NC-SA 4.0 ou CC BY-NC-ND 4.0 para textos, fotos, arte e trabalhos.
  Código e conteúdo podem ter licenças diferentes no mesmo repositório (como na LinuPedia).
- **Titular:** `Luiz Matheus Moraes Vega (Seiabras)`. A exceção é o V²Tech, cujo titular é a V2 Tech Soluções Ltda.
- **Material de terceiros** (fotos do Commons, sons, fontes, bibliotecas, enunciados de professor, marcas e personagens
  de outros, conteúdo de cliente) continua com o dono e a licença originais; o arquivo de licença diz isso, e os
  créditos ficam no projeto.
- **Público ou privado é outra decisão:** antes de abrir um repositório privado, conferir o histórico inteiro de
  commits atrás de senha, chave e dado pessoal, porque tudo que já foi commitado fica à vista.
- **No rodapé de todo site** (3/12/2026): o © aparece no rodapé, ou, onde não há rodapé, no lugar equivalente (a capa
  do jogo, a barra de status). Projeto próprio: “© ano Luiz Matheus Moraes Vega · Todos os direitos reservados”, ou a
  licença aberta com o link para o arquivo dela. Site de cliente: “© ano Nome do cliente · Site feito por Linu Sites”.
  A linha nasce em pt-BR e entra nas outras línguas na leva da tradução.
- **Termos de uso e privacidade em todo site** (3/12/2026): todo site no ar tem a página de Termos de uso e a de
  Privacidade (LGPD), ligadas no rodapé, escritas a partir do que o site faz de verdade (formulário, conta, e-mail,
  `localStorage`, contagem de visitas, serviço de terceiros), nunca de um modelo genérico sem conferir. Em site de
  cliente, as duas saem em nome do cliente, com os dados dele, e só vão ao ar depois que ele aprovar.
- A licença de cada repositório está em `linuarquivos/github/README.md` (seção “Licenças”).
