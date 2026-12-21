/* ─────────────────────────────────────────────
   사이트 설정 — 여기만 고치면 홈 전체에 반영돼요.
   관리 화면(/admin)의 "설정" 탭에서 바꾸면 이 파일이 저절로 다시 써져요.
   (관리 도구 tools/*.html 도 이 파일을 같이 읽어요)
   ───────────────────────────────────────────── */
window.SITE_CONFIG = {
  // 브라우저 탭 제목 · 왼쪽 위 이름 · 창 주소줄에 보이는 글자
  title: 'MY HOMEPAGE',
  urlLabel: 'www.my-homepage.com',

  // 화면 방식
  //  'popup' : 메뉴를 누르면 화면 가운데에 창이 떠요
  //  'page'  : 티스토리처럼 메뉴 옆 본문 자리에 바로 나와요 (닫기 없이 계속 보여요)
  view: 'popup',
  // 'page' 방식일 때 첫 화면에 보여줄 메뉴 (예: 'diary', 'profile')
  pageHome: 'diary',

  // 사이트를 올릴 곳 (README의 "시작하기"에서 둘 중 하나를 골라요)
  //  'vercel' : Vercel에 올려요. 방명록까지 모든 기능을 써요.
  //  'github' : GitHub Pages에 올려요. 가입할 곳이 하나 줄지만 방명록은 메뉴에서 빠져요.
  host: 'vercel',

  // 관리 도구가 글을 올릴 GitHub 저장소 (README의 "관리 도구 쓰기" 참고)
  github: { owner: 'pyr5218', repo: '-', branch: 'main' },

  // 테마
  //  preset: 'basic'(흰색) / 'cream'(크림) / 'pink'(핑크) / 'mint'(민트) / 'sky'(하늘) / 'mono'(모노)
  //  mode: 처음 보이는 밝기 'light' / 'dark' / 'auto'(방문자 기기 설정 따라)
  //  toggle: true면 위쪽에 ☾/☀ 버튼이 생겨서 방문자가 밝기를 바꿀 수 있어요
  //  colors: 직접 고른 색으로 덮어써요. 예: { accent: '#e46f8e', bg: '#fffaf0' } (bg, fg, muted, line, panel, soft, accent)
  theme: { preset: 'basic', mode: 'light', toggle: false, colors: {} }, // 카지노 디자인을 쓰니까 밝기 버튼은 꺼 뒀어요

  // 메뉴 이름 (data/*.json 파일 이름과 짝이에요)
  labels: {
    profile: 'Info',
    characters: 'Characters',
    diary: 'Log',
    gallery: 'Gallery',
    timeline: 'Timeline',
    banner: 'Banner',
    guest: 'Guestbook',
    widget: 'Widget',
    search: 'Search'
  },

  // 첫 화면 메뉴 순서. sub가 있으면 누를 때 하위 메뉴가 펼쳐져요.
  // 쓸 수 있는 key: profile, characters, diary, gallery, timeline, banner, guest, widget
  menu: [
    { key: 'characters' },
    { key: 'archive', title: 'Archive', sub: ['diary', 'gallery'] },
    { key: 'timeline' },
    { key: 'extra', title: 'Extra', sub: ['widget', 'banner', 'guest'] }
  ],

  // ── 첫 화면 (Take it easy, 宝贝) ──
  home: {
    // 페어 대표 사진: img/ 폴더에 넣고 경로를 적어요. 비워두면 사진 자리 안내가 보여요.
    pairImage: '',              // 예: 'img/pair.jpg'
    pairNames: ['NAME A', 'NAME B'],
    pairCaption: '우리 페어 한 줄 소개'
  },

  // Profile 창에 들어갈 내용 (HTML 써도 돼요)
  profile: {
    name: 'OWNER',
    lines: ['자기소개 한 줄', '두 번째 줄', '세 번째 줄'],
    notice: ['공지사항을 여기에 적어요.'],
    image: '' // 예: 'img/profile.jpg' — 비워두면 사진 칸이 안 나와요
  },

  // Profile 아래 링크 버튼 [이름, 주소]
  links: [
    ['Twitter', 'https://twitter.com/'],
    ['Blog', 'https://example.com/']
  ],

  // 갤러리 탭 [값, 이름]. 탭이 하나면 탭 줄이 안 보여요.
  galleryGroups: [['A', 'ALL']],

  // 갤러리 보기 방식
  //  style: 'grid' = 사진형 (썸네일 바둑판) / 'list' = 목록형 (작은 썸네일 + 제목 한 줄씩)
  //  ratio: 사진형 썸네일 비율 (가로/세로). 예: '1/1' 정사각형, '3/4' 세로형, '4/3' 가로형, '16/9' 와이드
  //  columns: 사진형 한 줄에 몇 칸 (PC 기준. 휴대폰은 2칸)
  gallery: { style: 'grid', ratio: '1/1', columns: 4 },

  // 한 페이지에 보여줄 글 개수
  perPage: 12,

  // 방명록 위쪽 안내 문구 (방명록은 사이트 안에 저장돼요. README의 "방명록 켜기" 참고)
  guestbook: { hint: '남기고 싶은 말을 적어주세요.' },

  // 위젯 칸: 원하는 위젯을 직접 넣어요. 하나가 탭 하나예요.
  // html에는 아무 HTML/CSS/JS나 넣을 수 있어요 (README의 "위젯 넣기" 참고).
  widgets: [
    // { tab: 'D-DAY', html: '<div>여기에 위젯 HTML</div>' },
  ],

  // 배경음악 (선택). 파일은 audio/ 폴더에 넣어요. 비워두면 플레이어가 안 나와요.
  // lyrics는 [초, 가사] 목록이고, 없으면 빼도 돼요.
  music: [
    // { title: '곡 제목', artist: '아티스트', src: 'audio/song.mp3', lyrics: [[0, '첫 줄'], [5.2, '둘째 줄']] },
  ],

  // 글 맨 아래에 붙는 짧은 문구 (비워도 돼요)
  footer: ''
};
