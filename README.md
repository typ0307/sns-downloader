# SNS Media Downloader

Next.js 앱으로 Instagram 게시물·릴스·스토리, X 게시물, Pinterest 핀의 미디어를 추출하고 ZIP으로 다운로드합니다. UI는 한국어, English, 日本語, 中文을 지원합니다.

## 기술 스택

- Next.js App Router / React / TypeScript
- `youtube-dl-exec`와 yt-dlp Linux standalone 바이너리 (Python 런타임 불필요)
- Vercel Node.js Function

## 로컬 개발

Node.js 20 이상이 필요합니다. Node 26도 사용할 수 있습니다.

```sh
npm install
npm run dev
```

`http://localhost:3000`에서 앱을 확인합니다. 프로덕션 빌드는 `npm run build`, 로컬 프로덕션 실행은 `npm run start`를 사용합니다.

## Vercel 배포

Git 저장소를 Vercel에 가져오면 Next.js 프로젝트로 자동 감지됩니다. `vercel.json`이 Linux standalone yt-dlp 바이너리를 설치하고 런타임 바이너리 경로를 지정하므로 Python 런타임이나 별도 환경 변수는 필요하지 않습니다. API는 Node.js 런타임을 사용하며 최대 실행 시간은 60초로 설정되어 있습니다. Vercel 계정/플랜의 함수 실행 시간 제한이 더 낮으면 해당 제한을 따릅니다.

단일 미디어는 원본 파일 그대로 스트리밍 응답하며, 여러 미디어(캐러셀 등)는 함수의 임시 디렉터리에서 ZIP으로 묶어 전달합니다. 요청 종료 시 임시 파일은 삭제됩니다. yt-dlp가 제공하는 각 플랫폼 추출기는 플랫폼 변경에 따라 동작이 달라질 수 있습니다.

## 로그인 필요 콘텐츠

Netscape 형식 `cookies.txt`를 선택적으로 업로드할 수 있습니다. 파일은 요청에만 사용되며 임시 디렉터리에서 삭제됩니다. 쿠키는 민감한 로그인 정보를 포함하므로 신뢰할 수 있는 배포 인스턴스에서만 사용하고, 공유 기기에서는 업로드하지 마세요.
