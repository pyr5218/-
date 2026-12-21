# 개인 홈페이지 제작 키트

메뉴를 누르면 창이 열리고, 그 안에 글·갤러리·타임라인·배너·방명록이 뜨는 개인 홈페이지의 **뼈대**예요.
디자인과 내용은 전부 비어 있어요. 내 취향대로 꾸며서 쓰면 돼요.

## 들어 있는 것

| 파일 | 하는 일 |
| --- | --- |
| `config.js` | 사이트 이름, 메뉴, 프로필, 링크, 위젯, 배경음악 등 **설정 전부** |
| `style.css` | 디자인. 맨 위 색·글꼴 변수만 바꿔도 분위기가 바뀌어요 |
| `index.html` | 화면 틀 |
| `app.js` | 동작 (메뉴, 창, 글 목록, 잠긴 글, 갤러리 등) |
| `data/*.json` | 목록 (글 제목, 갤러리, 배너, 타임라인, 캐릭터) |
| `posts/<카테고리>/<제목>.html` | 글 본문 |
| `tools/` | 관리 도구 (글쓰기, 글 수정, 사진 업로드, 배너 관리, 글 잠금) |
| `img/`, `audio/` | 사진·음악 넣는 곳 (비어 있어요) |
| `api/guestbook.js` | 방명록 저장 기능 (Vercel에서 돌아가요) |
| `vercel.json`, `404.html` | `/diary/글제목` 같은 주소로 바로 들어와도 열리게 해 줘요 |

## 기능

- **메뉴**: `config.js`의 `menu` 순서대로 나와요. 하위 메뉴(`sub`)도 만들 수 있어요.
- **화면 방식 두 가지**: `config.js`의 `view`로 골라요.
  - `'popup'`: 메뉴를 누르면 화면 가운데에 창이 떠요. ESC나 바깥을 누르면 닫혀요.
  - `'page'`: 티스토리처럼 왼쪽에 메뉴, 오른쪽 본문 자리에 글이 바로 나와요. 첫 화면에 보여줄 메뉴는 `pageHome`으로 정해요.
- **글 목록** (Log / 카테고리 1 / 카테고리 2): 페이지 넘기기, 이전 글·다음 글이 있어요. 이름은 `config.js`의 `labels`에서 원하는 대로 바꿔요.
- **잠긴 글**: 비밀번호를 넣어야 열려요. 예시 글 `잠긴 글 예시`의 비밀번호는 `0000`이에요.
- **캐릭터**: 카드를 누르면 캐릭터 소개 글이 열려요.
- **갤러리**: `galleryGroups`로 탭을 나눌 수 있어요. `gallery.style`로 사진형(`'grid'`)과 목록형(`'list'`)을 고르고, 사진형은 `gallery.ratio`로 썸네일 비율(`'1/1'`, `'3/4'`, `'4/3'`, `'16/9'` 등)과 `gallery.columns`로 한 줄 칸 수를 정해요.
- **타임라인**, **배너**(내 배너 + 친구 배너), **방명록**(티스토리처럼 사이트 안에서 바로 쓰고 읽어요. 비밀글, 비밀번호로 삭제, 주인 답글·삭제).
- **위젯 칸**: 비어 있어요. 원하는 위젯을 직접 넣어요 (아래 참고).
- **배경음악**: 곡을 넣으면 왼쪽 아래에 플레이어가 생기고, 가사도 흘러가요.
- **관리 메뉴**: 내 GitHub 토큰을 넣은 브라우저에서만 WRITE / EDIT / PHOTO / BANNER 메뉴가 보여요.

## 시작하기

1. GitHub에 새 저장소를 만들고 이 폴더 안의 파일을 전부 올려요.
2. [Vercel](https://vercel.com)에서 그 저장소를 불러와 **Deploy**를 눌러요 (설정은 그대로).
3. `config.js`를 열어 `view`(창 방식 / 티스토리 방식), `title`, `urlLabel`, `github`(내 아이디·저장소 이름), `profile`, `links`를 내 걸로 바꿔요.
4. `style.css` 맨 위 `:root` 변수로 색과 글꼴을 바꾸고, 원하는 만큼 디자인을 꾸며요.

> 사이트는 도메인 맨 위(`https://내주소.com/`)에 올려야 해요. `https://아이디.github.io/저장소/` 처럼 하위 폴더에 올리면 주소가 꼬여요.

## 관리 도구 쓰기 (글쓰기 · 사진 · 배너)

1. GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate new token
2. Repository access → **Only select repositories** → 내 홈페이지 저장소 선택
3. Permissions → **Contents: Read and write**
4. 만든 토큰을 복사해요.
5. 내 사이트 주소 뒤에 `/admin`을 붙여 들어가서 (예: `https://내주소.com/admin`) 토큰 칸에 붙여넣고 한 번 올리면, 그 브라우저에 저장돼요.
6. 그 뒤로는 사이트 위쪽에 관리 메뉴가 보여요. 올린 글은 1~2분 뒤 사이트에 반영돼요.

토큰은 비밀번호와 같아요. 다른 사람에게 보내거나 파일에 적어 올리지 마세요.

## 직접 글 추가하기 (관리 도구 없이)

1. `data/diary.json`에 `{ "id": "글제목", "label": "글제목" }`를 맨 위에 추가해요.
2. `posts/diary/글제목.html` 파일을 만들고 본문을 HTML로 써요.

카테고리 1·2도 같은 형식으로 `data/cat1.json`, `posts/cat1/` (2는 `cat2`)에 넣어요. 갤러리는 `{ "id": "image-02", "thumbLabel": "IMAGE 02", "thumb": "img/사진.jpg", "group": "A" }` 형식이에요.

## 위젯 넣기

`config.js`의 `widgets`에 하나씩 넣으면 위젯 창에 탭으로 나와요. `home: true`를 붙이면 첫 화면 오른쪽에도 늘 보여요.

```js
widgets: [
  { tab: 'D-DAY', home: true, html: '<b id="dd"></b><script>document.getElementById("dd").textContent = "D+" + Math.floor((Date.now() - new Date("2026-01-01")) / 864e5);</script>' },
  { tab: 'MEMO', html: '<p>자유롭게 HTML을 넣어요.</p>' }
]
```

HTML, CSS, `<script>` 모두 쓸 수 있어요. 디데이, 시계, 음악 위젯, 다른 사이트에서 받은 위젯 코드 등 원하는 걸 넣으면 돼요.

## 배경음악 넣기

곡 파일을 `audio/`에 넣고 `config.js`의 `music`에 적어요.

```js
music: [
  { title: '곡 제목', artist: '아티스트', src: 'audio/song.mp3', lyrics: [[0, '첫 줄'], [5.2, '둘째 줄']] }
]
```

`lyrics`의 숫자는 그 줄이 나오는 시간(초)이에요. 가사가 없으면 빼도 돼요.

## 방명록 켜기

방명록 글은 같은 저장소의 `guestbook-data` 브랜치에 `guestbook.json`으로 저장돼요. 사이트 글과 섞이지 않고, 방명록이 달릴 때마다 사이트가 다시 배포되지도 않아요.

1. GitHub에서 방명록 저장용 토큰을 하나 더 만들어요. Settings → Developer settings → Fine-grained tokens에서 이 저장소만 고르고 **Contents: Read and write**를 줘요.
2. Vercel 프로젝트 → Settings → Environment Variables에 세 개를 넣어요.
   - `GB_TOKEN`: 1번 토큰
   - `GB_REPO`: `내 아이디/내 저장소`
   - `GB_BRANCH`: `guestbook-data` (안 넣으면 이 이름을 써요)
3. Vercel에서 다시 배포(Redeploy)해요. 첫 글이 달릴 때 브랜치가 저절로 만들어져요.

- 손님은 이름, 비밀번호, 내용을 쓰고 **비밀글**을 고를 수 있어요. 비밀글은 주인만 내용을 봐요.
- 손님은 자기 비밀번호로 글을 지울 수 있어요.
- 관리 토큰을 넣은 브라우저(주인)에서는 비밀글이 보이고, 아무 글이나 **삭제**하거나 **답글**을 달 수 있어요.
- 방명록은 Vercel에서만 돌아가요. GitHub Pages나 내 컴퓨터에서 파일만 열면 "불러오지 못했어요"가 떠요.
- **주의**: 저장소가 공개(public)면 `guestbook-data` 브랜치의 `guestbook.json`도 GitHub에서 누구나 볼 수 있어요. 비밀글까지 지키려면 저장소를 비공개(private)로 하거나, 방명록만 담을 비공개 저장소를 따로 만들어 `GB_REPO`에 그 저장소를, `SITE_REPO`에 사이트 저장소(`내 아이디/내 저장소`)를 넣어요. 그러면 관리 토큰으로 주인 확인이 돼요. 비밀번호는 원래 글자 대신 바꾼 값(해시)으로만 저장돼요.

---

## 🏠 첫 화면 (Take it easy, 宝贝)

첫 화면은 내 홈페이지예요: 카테고리 메뉴(키트의 menu 그대로, 누르면 팝업) · 페어 대표 사진, 그리고 부가 기능으로 칩 상자와 카지노 입구.
Info(프로필)·방명록도 카테고리처럼 메뉴에서 팝업으로 열려요.

| 고치고 싶은 것 | 파일 |
|---|---|
| 페어 대표 사진·이름·한 줄 소개 | `config.js` 의 `home` |
| 메뉴 이름·순서 | `config.js` 의 `labels`, `menu` |
| Info 창 내용 | `config.js` 의 `profile` |
| 첫 화면 디자인 (PC / 폰) | `casino/floors/home.html` / `casino/floors/m-home.html` |
| 오른쪽 위 MENU 버튼·아래 HOME 버튼 | `casino/home.css` |
| 팝업 창 모양 (캐릭터 두 명 꽉 채우기, 주소줄 숨김 등) | `casino/popup.css` |
| 캐릭터 이름·한 줄 소개·사진 | `data/characters.json` (`thumb` 에 사진 경로) |

## 🎰 카지노 (부가 기능)

| 고치고 싶은 것 | 파일 |
|---|---|
| 각 층 글자·색·배치 (PC) | `casino/floors/lobby.html`, `jackpot.html`, `sicbo.html`, `poker.html`, `lastcall.html`, `mahjong.html`, `chess.html` |
| 각 층 글자·색·배치 (폰, 너비 720px 이하) | `casino/floors/m-lobby.html` … `m-chess.html` |
| 층 순서·아래 버튼 이름 | `casino/casino.js` 맨 위 `FLOORS` |
| 아래 층 버튼 줄·메뉴 서랍·팝업 테두리 | `casino/casino.css` |
| 프로필·로그·방명록 내용 | 원래대로 `config.js`, `data/`, `posts/` |

- 층 파일 안에서 `{{ 이름 }}` 으로 된 부분은 게임이 채우는 값이라 그대로 두세요. 그 밖의 글자는 바로 고쳐도 돼요.
- 게임 규칙(배당, 칩 기준)은 각 층 파일 맨 아래 `<script type="text/x-dc">` 안에 있어요.
- 칩은 방문자 브라우저마다 저장돼요 (`localStorage` 의 `baobei_chips_v1`).
- `casino/dc.js` 는 층 파일을 화면에 띄우는 실행기라서 건드릴 일이 없어요.
- 게임 확률은 단계가 올라갈수록 낮아져요. 각 층 파일에서 `하우스 보정` 주석이 달린 줄의 숫자(예: `0.28`, `0.3`)를 바꾸면 조절돼요.
- 화면은 창 크기에 맞춰 여백 없이 꽉 채워요. 가장자리에 붙은 배경·띠는 늘어나고 나머지는 가운데를 지켜요.
