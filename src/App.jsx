import React, { useState, useEffect } from 'react';
import { X, ScanLine, Delete, Settings, ShieldCheck, UserSquare, Wallet, Home, Menu, ArrowLeft, Zap, Camera, Edit3 } from 'lucide-react';

export default function App() {
  // QR 코드 매트릭스 (원본 사진에서 픽셀 단위로 추출한 21x21 데이터)
  const QR_MATRIX = [
    [1,1,1,1,1,1,1,0,0,1,0,1,1,0,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,1,1,1,0,0,1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,1,0,1,1,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,0,1,0,1,0,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,0,0,1,0,0,0,1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,1,0,1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [0,0,0,0,0,0,0,0,1,0,1,0,1,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,1,0,1,1,0,1,1,0,0,0,0,0,0,0,0],
    [1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,0,0,0,0,1,0],
    [1,1,1,0,0,1,1,0,1,1,0,0,0,0,1,1,1,0,0,0,1],
    [1,0,1,1,1,1,0,0,0,1,0,0,1,1,1,0,0,0,1,1,1],
    [1,1,0,1,0,1,1,1,1,0,0,0,0,0,1,0,0,0,0,0,1],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,1],
    [1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,1,1,0,0],
    [1,0,1,1,1,0,1,0,1,0,1,1,0,0,0,0,0,1,1,1,0],
    [1,0,1,1,1,0,1,0,1,1,1,1,1,1,1,1,1,1,0,0,1],
    [1,0,1,1,1,0,1,0,1,0,0,1,0,0,0,0,0,0,0,1,1],
    [1,0,0,0,0,0,1,0,0,0,1,1,0,1,0,1,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,1,1,0,1,0,0,1,0,0,0,1,0],
  ];

  const [screen, setScreen] = useState('splash');
  const [password, setPassword] = useState([]);
  const [activeTab, setActiveTab] = useState('운전면허');
  const [toggleOn, setToggleOn] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrTimer, setQrTimer] = useState(30); // QR 남은 시간
  const [currentTime, setCurrentTime] = useState(new Date()); // 실시간 시계
  const [showCaptureWarning, setShowCaptureWarning] = useState(false); // 캡쳐 차단 경고

  // 신분증 정보 상태 (편집 가능)
  const [idInfo, setIdInfo] = useState({
    photo: null, // 사용자가 업로드한 사진 (없으면 토토로 기본)
    name: '토토로',
    licenseNumber: '696969- 747474',
    issueDate: '6974.69.74',
    address1: '00광역시 0구',
    address2: '00로 000 000동 000호 (00동, 00아파트)',
    serialNumber: '18-74-502766-02',
    legalDate: '6974.69.74',
  });

  // 편집 임시 저장용
  const [editForm, setEditForm] = useState(idInfo);

  useEffect(() => {
    if (screen === 'splash') {
      const timer = setTimeout(() => setScreen('password'), 2500);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  // QR 모달 카운트다운 (열리면 30초부터 0까지)
  useEffect(() => {
    if (showQRModal) {
      setQrTimer(30);
      const interval = setInterval(() => {
        setQrTimer((prev) => {
          if (prev <= 1) {
            // 0초 되면 다시 30초로 리셋 (실제 PASS는 갱신됨)
            return 30;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [showQRModal]);

  // 실시간 시계 (1초마다 갱신)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 🚫 캡쳐 방지 (모바일) - 신분증/QR 모달 화면에서만 작동
  useEffect(() => {
    // 신분증 화면이거나 QR 모달이 열려있을 때만
    const isProtectedScreen = screen === 'id' || showQRModal;
    if (!isProtectedScreen) return;

    // 캡쳐 시도 감지 시 경고 표시
    const triggerWarning = () => {
      setShowCaptureWarning(true);
      // 3초 후 자동으로 닫기
      setTimeout(() => setShowCaptureWarning(false), 3000);
    };

    // === 모바일 캡쳐 감지 핵심 로직 ===
    // 모바일에서 스크린샷을 찍으면 잠깐 앱이 백그라운드로 가면서
    // visibilitychange / blur / pagehide 이벤트가 발생함
    // 또한 iOS는 스크린샷 시 화면이 잠깐 깜빡이며 blur 발생

    let lastBlurTime = 0;

    // 1. 페이지 가시성 변경 감지 (앱 전환, 스크린샷 시 발생)
    const handleVisibilityChange = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        triggerWarning();
      }
    };

    // 2. 윈도우 blur 감지 (스크린샷 / 앱 전환 시 발생)
    const handleBlur = () => {
      const now = Date.now();
      // 너무 자주 발생하지 않도록 0.5초 디바운스
      if (now - lastBlurTime > 500) {
        lastBlurTime = now;
        triggerWarning();
      }
    };

    // 3. 페이지 숨김 (iOS 사파리 등)
    const handlePageHide = () => {
      triggerWarning();
    };

    // 4. iOS 길게 누르기 (이미지 저장 메뉴) 차단
    const handleTouchStart = (e) => {
      // 길게 누르는 동작 감지 위해 timeout
    };

    // 5. 이미지 길게 눌러서 저장 메뉴 차단 (iOS Safari)
    const handleContextMenu = (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerWarning();
      return false;
    };

    // 6. 드래그 차단 (이미지 끌어서 저장)
    const handleDragStart = (e) => {
      e.preventDefault();
      return false;
    };

    // 이벤트 등록
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('touchstart', handleTouchStart, { passive: true });

    // cleanup
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('touchstart', handleTouchStart);
    };
  }, [screen, showQRModal]);

  // 날짜/시간을 "YYYY.MM.DD HH:mm:ss" 형식으로 변환
  const formatDateTime = (date) => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mi = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${mi}:${ss}`;
  };

  const keypadNumbers = [
    ['2', '6', '', '5'],
    ['4', '8', '7', '0'],
    ['3', '9', '', '1'],
  ];

  const handleNumberPress = (num) => {
    if (num === '' || password.length >= 6) return;
    const newPassword = [...password, num];
    setPassword(newPassword);
    if (newPassword.length === 6) {
      setTimeout(() => setScreen('home'), 300);
    }
  };

  const handleDelete = () => setPassword(password.slice(0, -1));
  const handleSubmit = () => setScreen('home');
  const handleReset = () => {
    setPassword([]);
    setScreen('splash');
  };

  // 사진 업로드 핸들러
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm({ ...editForm, photo: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const openEditModal = () => {
    setEditForm(idInfo);
    setShowEditModal(true);
  };

  const saveEdit = () => {
    setIdInfo(editForm);
    setShowEditModal(false);
  };

  // ====== 스플래시 화면 ======
  if (screen === 'splash') {
    return (
      <div className="w-full h-screen bg-white flex flex-col items-center justify-between py-16 px-6 relative overflow-hidden">
        <div className="flex-1 flex items-center justify-center">
          <div className="flex gap-1.5">
            {['P', 'A', 'S', 'S'].map((letter, idx) => (
              <div
                key={idx}
                className="w-16 h-16 flex items-center justify-center rounded-md relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  boxShadow: '0 1px 2px rgba(220, 38, 38, 0.15), 0 4px 8px rgba(220, 38, 38, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
                }}
              >
                {/* 미세 광택 */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%)',
                  }}
                ></div>
                <span className="text-white text-4xl font-black relative z-10" style={{ letterSpacing: '-0.02em' }}>
                  {letter}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full border-2 border-orange-500 flex items-center justify-center">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
            </div>
            <span className="text-gray-700 text-sm font-semibold">한화생명</span>
          </div>
          <h2 className="text-center leading-tight">
            <span className="text-orange-500 text-3xl font-black">출출한데</span>
            <br />
            <span className="text-orange-500 text-3xl font-black">상품권</span>
            <span className="text-gray-800 text-3xl font-black"> 좀 받아볼까?</span>
          </h2>
          <div className="relative mt-2">
            <div
              className="w-72 h-40 rounded-xl flex flex-col items-center justify-center text-white relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #172554 100%)',
                boxShadow: '0 4px 12px rgba(30, 58, 138, 0.3), 0 8px 24px rgba(30, 58, 138, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
              }}
            >
              {/* 다이아몬드 무늬 패턴 */}
              <div className="absolute inset-0 opacity-25">
                <div className="absolute top-4 left-4 w-32 h-32 border border-white/40 rotate-12 rounded-sm"></div>
                <div className="absolute bottom-4 right-4 w-24 h-24 border border-white/40 -rotate-12 rounded-sm"></div>
                <div className="absolute top-8 right-8 w-16 h-16 border border-white/30 rotate-45 rounded-sm"></div>
              </div>
              {/* 광택 */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 30%, transparent 70%, rgba(0,0,0,0.1) 100%)',
                }}
              ></div>
              <p className="text-xs mb-1 z-10 tracking-wide">모바일 상품권</p>
              <p className="text-3xl font-black z-10 tracking-tight">GS25</p>
              <p className="text-2xl font-bold z-10">10,000원</p>
              <p className="text-[10px] mt-2 z-10 opacity-90">Lifestyle Platform <span className="font-bold">GS25</span></p>
            </div>
            <div className="absolute -left-6 bottom-2 text-4xl drop-shadow-md">🍜</div>
            <div className="absolute -right-4 top-2 text-4xl drop-shadow-md">🍣</div>
          </div>
          <p className="text-[10px] text-gray-500 mt-2">※ 준법감시인 확인필 CP 25-06-006 (2025.06.18~2026.06.17)</p>
          <div className="flex gap-1.5 mt-4">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
    );
  }

  // ====== 비밀번호 입력 화면 ======
  if (screen === 'password') {
    return (
      <div className="w-full h-screen bg-white flex flex-col">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex gap-0.5">
            {['P', 'A', 'S', 'S'].map((letter, idx) => (
              <div
                key={idx}
                className="w-7 h-7 flex items-center justify-center rounded-[5px] relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  boxShadow: '0 1px 2px rgba(220, 38, 38, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
                }}
              >
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%)' }}></div>
                <span className="text-white text-base font-black relative z-10" style={{ letterSpacing: '-0.02em' }}>{letter}</span>
              </div>
            ))}
          </div>
          <button onClick={handleReset} className="p-1">
            <X className="w-6 h-6 text-gray-700" strokeWidth={2} />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center leading-relaxed">
            등록한 비밀번호를<br />입력해주세요.
          </h2>
          <div className="flex gap-4 mt-12">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="w-3 h-3 rounded-full border-2 transition-all duration-200"
                style={{
                  backgroundColor: password.length > idx ? '#1f2937' : '#ffffff',
                  borderColor: password.length > idx ? '#1f2937' : '#d1d5db',
                  transform: password.length === idx + 1 ? 'scale(1.3)' : 'scale(1)',
                  boxShadow: password.length > idx ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
                }}
              ></div>
            ))}
          </div>
          <button className="mt-16 px-8 py-3 border border-gray-300 rounded-full flex items-center gap-2 btn-tap"
            style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
          >
            <ScanLine className="w-5 h-5 text-blue-500" strokeWidth={2} />
            <span className="text-gray-800 font-semibold">QR인증</span>
          </button>
          <button className="mt-6 text-sm text-gray-500 underline self-end btn-tap">비밀번호를 잊어버리셨나요?</button>
        </div>
        <div className="grid grid-cols-4 bg-gray-100 gap-px">
          {keypadNumbers.flat().map((num, idx) => (
            <button
              key={idx}
              onClick={() => handleNumberPress(num)}
              className={`h-16 text-2xl font-medium transition-all btn-tap ${
                num === '' ? 'bg-gray-100 cursor-default' : 'bg-white text-gray-800'
              }`}
              style={num !== '' ? {
                boxShadow: 'inset 0 -1px 0 rgba(0,0,0,0.04)',
              } : {}}
            >{num}</button>
          ))}
          <button disabled className="h-16 bg-gray-100"></button>
          <button onClick={handleDelete} className="h-16 bg-gray-100 active:bg-gray-200 flex items-center justify-center btn-tap">
            <Delete className="w-6 h-6 text-gray-700" strokeWidth={2} />
          </button>
          <button disabled className="h-16 bg-gray-100"></button>
          <button
            onClick={handleSubmit}
            className="h-16 text-white text-lg font-bold btn-tap relative overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <span className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></span>
            입력완료
          </button>
        </div>
      </div>
    );
  }

  // ====== 메인 홈 화면 ======
  if (screen === 'home') {
    const menuItems = [
      { icon: <ScanLine className="w-7 h-7 text-indigo-400" strokeWidth={2} />, title: 'QR인증', desc: 'PC(본인확인)과 무인점포에서 이용하세요.', badge: null },
      { icon: <ShieldCheck className="w-7 h-7 text-indigo-400" strokeWidth={2} />, title: '인증서 관리', desc: 'PASS인증서를 이용하세요.', badge: '미발급' },
      { icon: <UserSquare className="w-7 h-7 text-indigo-400" strokeWidth={2} />, title: '모바일 신분증', desc: '신분증도 안전하고 간편하게 확인하세요.', badge: null },
      { icon: <Wallet className="w-7 h-7 text-indigo-400" strokeWidth={2} />, title: 'PASS지갑', desc: '정부전자문서, 국민비서, 자격증명, 모두의 증명', badge: null },
    ];

    return (
      <div className="w-full h-screen bg-gray-50 flex flex-col">
        <div className="bg-white px-5 pt-4 pb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex gap-0.5">
              {['P', 'A', 'S', 'S'].map((letter, idx) => (
                <div
                  key={idx}
                  className="w-7 h-7 flex items-center justify-center rounded-[5px] relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    boxShadow: '0 1px 2px rgba(220, 38, 38, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
                  }}
                >
                  <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%)' }}></div>
                  <span className="text-white text-base font-black relative z-10" style={{ letterSpacing: '-0.02em' }}>{letter}</span>
                </div>
              ))}
            </div>
            <button onClick={handleReset} className="p-1">
              <Settings className="w-6 h-6 text-gray-700" strokeWidth={2} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <h1 className="text-xl">
              <span className="font-bold text-gray-900">{idInfo.name}님</span>
              <span className="text-gray-700 ml-1">안녕하세요.</span>
            </h1>
            <button className="text-sm text-gray-600 font-medium">인증내역 &gt;</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-20 space-y-3">
          {menuItems.map((item, idx) => (
            <button
              key={idx}
              onClick={() => setScreen('id')}
              className="w-full bg-white rounded-xl p-5 flex items-center gap-4 btn-tap"
              style={{
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 2px 8px rgba(0, 0, 0, 0.04)',
                animationDelay: `${idx * 0.05}s`,
                animation: 'cardEnter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both',
              }}
            >
              <div
                className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                }}
              >
                {item.icon}
              </div>
              <div className="flex-1 text-left">
                <h3 className="text-lg font-bold text-gray-900 mb-0.5">{item.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
              {item.badge && (
                <span className="text-xs text-gray-400 flex-shrink-0 px-2 py-1 bg-gray-50 rounded-md">
                  {item.badge}
                </span>
              )}
              <span className="text-gray-300 text-xl">›</span>
            </button>
          ))}
        </div>
        <div className="bg-white border-t border-gray-100 grid grid-cols-3 py-3 relative">
          {/* 활성 탭 인디케이터 */}
          <div className="absolute top-0 left-0 w-1/3 h-0.5 bg-gray-900"></div>
          <button className="flex flex-col items-center gap-1 btn-tap py-1">
            <Home className="w-6 h-6 text-gray-800" strokeWidth={2.2} fill="currentColor" />
            <span className="text-xs text-gray-900 font-bold">홈</span>
          </button>
          <button className="flex flex-col items-center gap-1 btn-tap py-1">
            <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center">
              <span className="text-white text-xs font-bold">W</span>
            </div>
            <span className="text-xs text-gray-400 font-medium">혜택</span>
          </button>
          <button className="flex flex-col items-center gap-1 btn-tap py-1">
            <Menu className="w-6 h-6 text-gray-400" strokeWidth={2} />
            <span className="text-xs text-gray-400 font-medium">전체</span>
          </button>
        </div>
      </div>
    );
  }

  // ====== 모바일 신분증 화면 ======
  return (
    <div className="w-full min-h-screen bg-white flex flex-col protected-screen" style={{ fontFamily: "'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif" }}>
      {/* Pretendard 폰트 + 광택 애니메이션 keyframes */}
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css');
        
        * {
          font-family: 'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, Roboto, 'Helvetica Neue', 'Segoe UI', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif !important;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        
        /* 사진 위로 흐르는 광택 띠 (오른쪽 → 왼쪽) */
        @keyframes shineSlide {
          0% {
            right: -50%;
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            right: 110%;
            opacity: 0;
          }
        }
        
        /* 파란 경고 띠 마퀴 */
        @keyframes marqueeSlide {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        
        /* 카드 진입 애니메이션 */
        @keyframes cardEnter {
          0% {
            opacity: 0;
            transform: translateY(20px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        /* 페이드 인 */
        @keyframes fadeIn {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        
        /* 슬라이드 업 (모달용) */
        @keyframes slideUp {
          0% {
            opacity: 0;
            transform: translateY(100%);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        /* 부드러운 펄스 (대기/주목 효과) */
        @keyframes softPulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.85;
            transform: scale(0.98);
          }
        }
        
        /* 홀로그램 미묘한 회전 */
        @keyframes holoRotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        /* 광채 점멸 */
        @keyframes sparkle {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        
        /* 카운트다운 마지막 5초 펄스 */
        @keyframes urgentPulse {
          0%, 100% {
            color: rgb(59, 130, 246);
            transform: scale(1);
          }
          50% {
            color: rgb(239, 68, 68);
            transform: scale(1.05);
          }
        }
        
        /* 진행 바 그라데이션 흐름 */
        @keyframes barFlow {
          0% { background-position: 0% 0%; }
          100% { background-position: 200% 0%; }
        }
        
        /* 카드 진입 클래스 */
        .card-enter {
          animation: cardEnter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both;
        }
        
        /* 모달 진입 */
        .modal-fade-in {
          animation: fadeIn 0.25s ease-out both;
        }
        
        .modal-slide-up {
          animation: slideUp 0.35s cubic-bezier(0.4, 0, 0.2, 1) both;
        }
        
        /* 버튼 탭 피드백 (커스텀) */
        .btn-tap {
          transition: transform 0.1s ease, opacity 0.1s ease, background-color 0.15s ease;
        }
        .btn-tap:active {
          transform: scale(0.97);
          opacity: 0.85;
        }
        
        /* 토글 부드러운 전환 */
        .toggle-thumb {
          transition: left 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.2s ease;
        }
        
        /* 텍스트 선택 비활성화 (앱 같은 느낌) */
        .no-select {
          -webkit-user-select: none;
          user-select: none;
        }
        
        /* 진행 바 그라데이션 효과 */
        .progress-flow {
          background: linear-gradient(90deg, #60a5fa 0%, #3b82f6 50%, #60a5fa 100%);
          background-size: 200% 100%;
          animation: barFlow 2s linear infinite;
        }
        
        /* 🚫 캡쳐 방지 - 보호 화면에서 선택/드래그/저장 차단 */
        .protected-screen {
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
          -webkit-touch-callout: none;
          -webkit-tap-highlight-color: transparent;
        }
        .protected-screen img,
        .protected-screen svg {
          -webkit-user-drag: none;
          -khtml-user-drag: none;
          -moz-user-drag: none;
          -o-user-drag: none;
          user-drag: none;
          pointer-events: auto;
        }
        
        /* 인쇄 시 화면 가리기 */
        @media print {
          .protected-screen {
            display: none !important;
          }
          body::before {
            content: "캡처할 수 없습니다";
            display: block;
            font-size: 24px;
            text-align: center;
            padding: 50px;
          }
        }
      `}</style>
      {/* 상단 헤더 */}
      <div className="bg-white px-4 pt-3 pb-0">
        <div className="flex items-center justify-between h-12 relative">
          <button onClick={() => setScreen('home')} className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100">
            <ArrowLeft className="w-5 h-5 text-blue-500" strokeWidth={2.5} />
          </button>
          <h1 className="text-xl font-bold text-gray-900 absolute left-1/2 -translate-x-1/2">모바일신분증</h1>
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-gray-700" strokeWidth={2} fill="currentColor" />
            <button onClick={openEditModal} className="p-1 active:bg-gray-100 rounded-full">
              <Settings className="w-6 h-6 text-gray-700" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* 탭 메뉴 */}
        <div className="grid grid-cols-3 mt-2">
          {[
            { name: '운전면허', badge: true },
            { name: '주민등록', badge: true },
            { name: '스마트티켓', badge: false },
          ].map((tab) => (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className="relative pb-3 pt-2 flex items-center justify-center gap-1"
            >
              <span className={`text-base font-bold ${activeTab === tab.name ? 'text-gray-900' : 'text-gray-400'}`}>
                {tab.name}
              </span>
              {tab.badge && (
                <span className="text-[8px] leading-[9px] text-gray-500 bg-gray-100 rounded px-1 py-0.5 text-center">
                  확인<br />서비스
                </span>
              )}
              {activeTab === tab.name && (
                <div className="absolute bottom-0 left-4 right-4 h-[3px] bg-gray-900 rounded-full"></div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 신분증 카드 */}
      <div className="px-3 pt-3">
        <div
          className="bg-white rounded-2xl overflow-hidden border border-gray-100 card-enter"
          style={{
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.06), 0 12px 24px rgba(59, 130, 246, 0.04)',
          }}
        >
          {/* 상단 파란 경고 배너 (왼쪽으로 계속 흐르는 마퀴) */}
          <div className="bg-blue-600 text-white text-[11px] py-1.5 font-medium overflow-hidden whitespace-nowrap">
            <div
              className="inline-flex"
              style={{
                animation: 'marqueeSlide 9s linear infinite',
              }}
            >
              {/* 같은 문구를 2번 반복 (끊김 없는 무한루프 효과) */}
              <span className="px-6">
                위변조 및 부정 사용 금지 (위반시 3년 이하의 징역 또는 3천만원 이하의 벌금)
              </span>
              <span className="px-6">
                위변조 및 부정 사용 금지 (위반시 3년 이하의 징역 또는 3천만원 이하의 벌금)
              </span>
            </div>
          </div>

          {/* 카드 본체 - 홀로그램 배경 */}
          <div className="relative bg-white overflow-hidden">
            {/* 한국 모바일 운전면허증 보안 패턴 정밀 재현 */}
            <div className="absolute inset-0">
              <svg viewBox="0 0 400 700" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
                <defs>
                  {/* 전체 베이스 그라데이션 - 옅은 청록/민트색 */}
                  <linearGradient id="baseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#f0fdfa" />
                    <stop offset="50%" stopColor="#f5fbff" />
                    <stop offset="100%" stopColor="#eff6ff" />
                  </linearGradient>

                  {/* 음양(태극) 위쪽 원의 그물망 패턴 */}
                  <pattern id="diamondMesh" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
                    <path d="M 0,2 L 2,0 L 4,2 L 2,4 Z" fill="none" stroke="#4338ca" strokeWidth="0.3" opacity="0.7" />
                  </pattern>

                  {/* 좌측 띠 - 미세 동심원 격자 */}
                  <pattern id="microCircles" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
                    <circle cx="7" cy="7" r="6" fill="none" stroke="#67e8f9" strokeWidth="0.2" opacity="0.6" />
                    <circle cx="7" cy="7" r="3.5" fill="none" stroke="#67e8f9" strokeWidth="0.2" opacity="0.6" />
                    <circle cx="7" cy="7" r="1" fill="none" stroke="#67e8f9" strokeWidth="0.2" opacity="0.6" />
                  </pattern>

                  {/* 미세 텍스처 (microtext 같은 글자 느낌) */}
                  <pattern id="microText" x="0" y="0" width="10" height="3" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="1.5" x2="2" y2="1.5" stroke="#94a3b8" strokeWidth="0.3" opacity="0.5" />
                    <line x1="3" y1="1.5" x2="4" y2="1.5" stroke="#94a3b8" strokeWidth="0.3" opacity="0.5" />
                    <line x1="5" y1="1.5" x2="7" y2="1.5" stroke="#94a3b8" strokeWidth="0.3" opacity="0.5" />
                    <line x1="8" y1="1.5" x2="9" y2="1.5" stroke="#94a3b8" strokeWidth="0.3" opacity="0.5" />
                  </pattern>

                  {/* 카드 전체 짠 직물 텍스처 */}
                  <pattern id="weaveBg" x="0" y="0" width="3" height="3" patternUnits="userSpaceOnUse">
                    <rect width="3" height="3" fill="#fafffe" />
                    <line x1="0" y1="1.5" x2="3" y2="1.5" stroke="#cbd5e1" strokeWidth="0.1" opacity="0.4" />
                    <line x1="1.5" y1="0" x2="1.5" y2="3" stroke="#cbd5e1" strokeWidth="0.1" opacity="0.4" />
                  </pattern>
                </defs>

                {/* === 1. 베이스 배경 === */}
                <rect width="400" height="700" fill="url(#baseGrad)" />
                <rect width="400" height="700" fill="url(#weaveBg)" opacity="0.5" />

                {/* === 2. 사진 좌측 띠 (큰 동심원 두 개 겹침) === */}
                {/* 좌측 띠 위쪽 큰 원 */}
                <g opacity="0.5">
                  {[...Array(22)].map((_, i) => (
                    <circle
                      key={`leftTop-${i}`}
                      cx="50"
                      cy="100"
                      r={5 + i * 6}
                      fill="none"
                      stroke="#5eead4"
                      strokeWidth="0.4"
                    />
                  ))}
                </g>
                {/* 좌측 띠 아래쪽 큰 원 */}
                <g opacity="0.5">
                  {[...Array(22)].map((_, i) => (
                    <circle
                      key={`leftBot-${i}`}
                      cx="50"
                      cy="220"
                      r={5 + i * 6}
                      fill="none"
                      stroke="#67e8f9"
                      strokeWidth="0.4"
                    />
                  ))}
                </g>
                {/* 좌측 띠 미세 격자 텍스처 */}
                <rect x="0" y="0" width="100" height="290" fill="url(#microCircles)" opacity="0.4" />

                {/* === 3. 사진 우측 띠 (큰 동심원 + 황금 촛불) === */}
                {/* 우측 띠 큰 동심원 (위) */}
                <g opacity="0.55">
                  {[...Array(28)].map((_, i) => (
                    <circle
                      key={`rightTop-${i}`}
                      cx="350"
                      cy="120"
                      r={5 + i * 5}
                      fill="none"
                      stroke="#7dd3fc"
                      strokeWidth="0.4"
                    />
                  ))}
                </g>
                {/* 우측 띠 큰 동심원 (아래) */}
                <g opacity="0.5">
                  {[...Array(20)].map((_, i) => (
                    <circle
                      key={`rightBot-${i}`}
                      cx="360"
                      cy="240"
                      r={4 + i * 5}
                      fill="none"
                      stroke="#86efac"
                      strokeWidth="0.35"
                    />
                  ))}
                </g>

                {/* === 4. 황금 촛불 (우측 띠 중앙) === */}
                <g>
                  {/* 촛불 후광 (방사형 빛줄기) */}
                  <g opacity="0.7">
                    {[...Array(16)].map((_, i) => {
                      const angle = (i * 22.5 - 90) * Math.PI / 180;
                      const x2 = 350 + Math.cos(angle) * 22;
                      const y2 = 130 + Math.sin(angle) * 22;
                      return (
                        <line
                          key={`flameRay-${i}`}
                          x1="350"
                          y1="130"
                          x2={x2}
                          y2={y2}
                          stroke="#67e8f9"
                          strokeWidth="0.5"
                        />
                      );
                    })}
                  </g>
                  {/* 후광 원 */}
                  <circle cx="350" cy="130" r="18" fill="none" stroke="#86efac" strokeWidth="0.4" opacity="0.6" />
                  <circle cx="350" cy="130" r="14" fill="none" stroke="#5eead4" strokeWidth="0.4" opacity="0.6" />
                  {/* 촛불 본체 (황금) */}
                  <ellipse cx="350" cy="128" rx="4" ry="9" fill="#fbbf24" opacity="0.9" />
                  <ellipse cx="350" cy="129" rx="2" ry="6" fill="#fef08a" opacity="0.95" />
                  {/* 촛불 심지 받침 */}
                  <ellipse cx="350" cy="138" rx="3" ry="1" fill="#65a30d" opacity="0.6" />
                </g>

                {/* === 5. 카드 중앙 (사진 아래부터): 거대한 공작 깃 부채꼴 === */}
                {/* 부채꼴 중심 좌표: (200, 480) */}
                {/* 위쪽 반원 부채꼴 - 안에서 밖으로 펼쳐지는 패턴 */}
                <g opacity="0.6">
                  {[...Array(180)].map((_, i) => {
                    const angle = (i * 1 - 180) * Math.PI / 180; // -180도 ~ 0도 (위쪽 반원)
                    const innerR = 70;
                    const outerR = 200;
                    const x1 = 200 + Math.cos(angle) * innerR;
                    const y1 = 480 + Math.sin(angle) * innerR;
                    const x2 = 200 + Math.cos(angle) * outerR;
                    const y2 = 480 + Math.sin(angle) * outerR;
                    return (
                      <line
                        key={`fanRay-${i}`}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#3b82f6"
                        strokeWidth="0.3"
                      />
                    );
                  })}
                </g>

                {/* 부채꼴 위에 호(arc) 라인들 (반원 동심원) */}
                <g opacity="0.5">
                  {[...Array(20)].map((_, i) => {
                    const r = 80 + i * 6;
                    return (
                      <path
                        key={`fanArc-${i}`}
                        d={`M ${200 - r},480 A ${r},${r} 0 0 1 ${200 + r},480`}
                        fill="none"
                        stroke="#1e40af"
                        strokeWidth="0.25"
                      />
                    );
                  })}
                </g>

                {/* 부채꼴 위 색깔 점들 (공작 깃 끝) */}
                <g opacity="0.55">
                  {[...Array(60)].map((_, i) => {
                    const angle = (i * 3 - 180) * Math.PI / 180;
                    const r = 175 + (i % 3) * 8;
                    const cx = 200 + Math.cos(angle) * r;
                    const cy = 480 + Math.sin(angle) * r;
                    const colors = ['#3b82f6', '#8b5cf6', '#fbbf24', '#10b981', '#ec4899', '#06b6d4'];
                    return (
                      <circle
                        key={`fanDot-${i}`}
                        cx={cx}
                        cy={cy}
                        r="1.5"
                        fill={colors[i % colors.length]}
                      />
                    );
                  })}
                </g>

                {/* === 6. 카드 중앙 하단: 음양(태극) 모양 === */}
                {/* 위치: (200, 510) */}
                {/* 외곽 큰 원 - 두 겹 */}
                <circle cx="200" cy="510" r="58" fill="none" stroke="#1e3a8a" strokeWidth="0.6" opacity="0.7" />
                <circle cx="200" cy="510" r="55" fill="none" stroke="#1e3a8a" strokeWidth="0.4" opacity="0.6" />
                <circle cx="200" cy="510" r="51" fill="none" stroke="#3b82f6" strokeWidth="0.3" opacity="0.5" />

                {/* 태극 S자 곡선으로 분할된 한쪽 영역 (그물망 채워짐) */}
                {/* 위쪽 큰 반원 + 작은 원으로 들어가는 S자 모양 */}
                <path
                  d="M 200,455 
                     A 55,55 0 0 1 200,565
                     A 27.5,27.5 0 0 1 200,510
                     A 27.5,27.5 0 0 0 200,455 Z"
                  fill="url(#diamondMesh)"
                  opacity="0.9"
                />
                {/* 그 위에 외곽선 추가 */}
                <path
                  d="M 200,455 
                     A 55,55 0 0 1 200,565
                     A 27.5,27.5 0 0 1 200,510
                     A 27.5,27.5 0 0 0 200,455"
                  fill="none"
                  stroke="#1e3a8a"
                  strokeWidth="0.7"
                  opacity="0.75"
                />
                {/* 작은 안쪽 원 (음양 점) */}
                <circle cx="200" cy="482.5" r="4" fill="none" stroke="#1e3a8a" strokeWidth="0.4" opacity="0.7" />
                <circle cx="200" cy="537.5" r="4" fill="none" stroke="#1e3a8a" strokeWidth="0.4" opacity="0.7" />

                {/* 태극 안에 들어가는 동심타원들 (윗부분 강조) */}
                <g opacity="0.4">
                  {[...Array(15)].map((_, i) => (
                    <ellipse
                      key={`yangE-${i}`}
                      cx="200"
                      cy="475"
                      rx={10 + i * 3}
                      ry={20 + i * 2}
                      fill="none"
                      stroke="#1e40af"
                      strokeWidth="0.3"
                    />
                  ))}
                </g>

                {/* === 7. 음양 양옆: 꽃잎/장미창(rosette) 패턴 === */}
                {/* 좌측 꽃 */}
                <g opacity="0.5" transform="translate(110, 510)">
                  {[...Array(12)].map((_, i) => (
                    <ellipse
                      key={`leftFlower-${i}`}
                      cx="0"
                      cy="0"
                      rx="22"
                      ry="6"
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="0.3"
                      transform={`rotate(${i * 15})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r="8" fill="none" stroke="#1e40af" strokeWidth="0.4" />
                  <circle cx="0" cy="0" r="4" fill="none" stroke="#1e40af" strokeWidth="0.3" />
                </g>

                {/* 우측 꽃 */}
                <g opacity="0.5" transform="translate(290, 510)">
                  {[...Array(12)].map((_, i) => (
                    <ellipse
                      key={`rightFlower-${i}`}
                      cx="0"
                      cy="0"
                      rx="22"
                      ry="6"
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="0.3"
                      transform={`rotate(${i * 15})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r="8" fill="none" stroke="#1e40af" strokeWidth="0.4" />
                  <circle cx="0" cy="0" r="4" fill="none" stroke="#1e40af" strokeWidth="0.3" />
                </g>

                {/* === 8. 좌우 가장자리 미세 패턴 (microtext 같은) === */}
                {/* 왼쪽 세로 띠 */}
                <rect x="0" y="290" width="80" height="350" fill="url(#microText)" opacity="0.6" />
                {/* 오른쪽 세로 띠 */}
                <rect x="320" y="290" width="80" height="350" fill="url(#microText)" opacity="0.6" />

                {/* === 9. 좌측 하단 작은 동심원 클러스터 === */}
                <g opacity="0.5">
                  {[...Array(15)].map((_, i) => (
                    <circle
                      key={`leftBotSmall-${i}`}
                      cx="40"
                      cy="620"
                      r={2 + i * 3}
                      fill="none"
                      stroke="#67e8f9"
                      strokeWidth="0.3"
                    />
                  ))}
                </g>
                {/* 좌측 하단 색깔 점들 */}
                <g opacity="0.7">
                  {[...Array(12)].map((_, i) => {
                    const angle = (i * 30) * Math.PI / 180;
                    const cx = 40 + Math.cos(angle) * 35;
                    const cy = 620 + Math.sin(angle) * 35;
                    const colors = ['#3b82f6', '#fbbf24', '#10b981', '#ec4899'];
                    return (
                      <circle
                        key={`leftBotDot-${i}`}
                        cx={cx}
                        cy={cy}
                        r="1"
                        fill={colors[i % colors.length]}
                      />
                    );
                  })}
                </g>

                {/* === 10. 우측 하단 작은 동심원 클러스터 === */}
                <g opacity="0.5">
                  {[...Array(15)].map((_, i) => (
                    <circle
                      key={`rightBotSmall-${i}`}
                      cx="365"
                      cy="630"
                      r={2 + i * 3}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="0.3"
                    />
                  ))}
                </g>

                {/* === 11. 카드 전체 미세 가로 wave 라인 (워터마크 느낌) === */}
                <g opacity="0.2">
                  {[...Array(40)].map((_, i) => (
                    <path
                      key={`hWave-${i}`}
                      d={`M 0,${i * 18 + 5} Q 100,${i * 18 + 5 + Math.sin(i * 0.7) * 8} 200,${i * 18 + 5} T 400,${i * 18 + 5}`}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="0.2"
                    />
                  ))}
                </g>

                {/* === 12. 미세 노이즈 점들 (종이 질감) === */}
                <g opacity="0.4">
                  {[...Array(150)].map((_, i) => {
                    const x = (i * 47) % 400;
                    const y = (i * 61) % 700;
                    const colors = ['#67e8f9', '#a78bfa', '#fbbf24'];
                    return (
                      <circle
                        key={`noiseDot-${i}`}
                        cx={x}
                        cy={y}
                        r="0.3"
                        fill={colors[i % colors.length]}
                      />
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* 우측 발급일 (세로) - 실시간 갱신 */}
            <div className="absolute top-3 right-2 text-[10px] text-gray-700 font-semibold z-10" style={{ writingMode: 'vertical-rl' }}>
              {formatDateTime(currentTime)}
            </div>

            {/* 사진 영역 - 가운데 박스 형태 (디테일 강화) */}
            <div className="relative z-10 px-12 pt-4 pb-3">
              <div
                className="aspect-[4/5] flex items-center justify-center overflow-hidden relative"
                style={{
                  background: 'linear-gradient(135deg, #ffffff 0%, #fafbff 50%, #f8fafc 100%)',
                  boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.6), inset 0 1px 4px rgba(0, 0, 0, 0.04), 0 2px 6px rgba(59, 130, 246, 0.05)',
                }}
              >
                {/* 광택 띠 1 (메인 - 주기적으로 흐름) */}
                <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-[45%] -skew-x-12"
                    style={{
                      right: '-50%',
                      background: 'linear-gradient(90deg, transparent 0%, rgba(96,165,250,0.0) 15%, rgba(96,165,250,0.5) 45%, rgba(219,234,254,0.7) 55%, rgba(96,165,250,0.5) 65%, rgba(96,165,250,0.0) 85%, transparent 100%)',
                      animation: 'shineSlide 2.8s ease-in-out infinite',
                      mixBlendMode: 'overlay',
                    }}
                  />
                </div>
                {/* 광택 띠 2 (서브 - 더 느리고 미묘하게) */}
                <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-[30%] -skew-x-6"
                    style={{
                      right: '-40%',
                      background: 'linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.0) 30%, rgba(168,85,247,0.2) 50%, rgba(168,85,247,0.0) 70%, transparent 100%)',
                      animation: 'shineSlide 4.2s ease-in-out infinite',
                      animationDelay: '1.4s',
                    }}
                  />
                </div>
                {/* 모서리 코너 점들 (미세한 보안 마크) */}
                <div className="absolute top-1 left-1 w-1.5 h-1.5 z-30">
                  <div className="w-full h-full border-l border-t border-blue-300 opacity-50"></div>
                </div>
                <div className="absolute top-1 right-1 w-1.5 h-1.5 z-30">
                  <div className="w-full h-full border-r border-t border-blue-300 opacity-50"></div>
                </div>
                <div className="absolute bottom-1 left-1 w-1.5 h-1.5 z-30">
                  <div className="w-full h-full border-l border-b border-blue-300 opacity-50"></div>
                </div>
                <div className="absolute bottom-1 right-1 w-1.5 h-1.5 z-30">
                  <div className="w-full h-full border-r border-b border-blue-300 opacity-50"></div>
                </div>

                {idInfo.photo ? (
                  <img src={idInfo.photo} alt="신분증 사진" className="w-full h-full object-cover" />
                ) : (
                  // 토토로 SVG (개선된 버전)
                  <svg viewBox="0 0 200 240" className="w-full h-full p-2">
                    {/* 몸통 (회색) */}
                    <ellipse cx="100" cy="135" rx="78" ry="88" fill="#6b6258" />
                    {/* 배 (베이지) */}
                    <ellipse cx="100" cy="155" rx="55" ry="68" fill="#e0d5a8" />
                    {/* 왼쪽 귀 */}
                    <path d="M 48 65 Q 38 20 70 55 Z" fill="#6b6258" />
                    {/* 오른쪽 귀 */}
                    <path d="M 152 65 Q 162 20 130 55 Z" fill="#6b6258" />
                    {/* 배 무늬 (V자 5개) */}
                    <path d="M 70 135 L 77 152 L 84 135" fill="none" stroke="#6b6258" strokeWidth="3.5" strokeLinecap="round" />
                    <path d="M 86 132 L 93 150 L 100 132" fill="none" stroke="#6b6258" strokeWidth="3.5" strokeLinecap="round" />
                    <path d="M 102 132 L 109 150 L 116 132" fill="none" stroke="#6b6258" strokeWidth="3.5" strokeLinecap="round" />
                    <path d="M 118 135 L 125 152 L 132 135" fill="none" stroke="#6b6258" strokeWidth="3.5" strokeLinecap="round" />
                    {/* 왼쪽 눈 */}
                    <ellipse cx="78" cy="92" rx="9" ry="11" fill="white" />
                    <circle cx="79" cy="93" r="5.5" fill="#1a1a1a" />
                    <circle cx="80.5" cy="91" r="2" fill="white" />
                    {/* 오른쪽 눈 */}
                    <ellipse cx="122" cy="92" rx="9" ry="11" fill="white" />
                    <circle cx="121" cy="93" r="5.5" fill="#1a1a1a" />
                    <circle cx="122.5" cy="91" r="2" fill="white" />
                    {/* 코 */}
                    <ellipse cx="100" cy="103" rx="2.5" ry="1.8" fill="#1a1a1a" />
                    {/* 입 (큰 미소) */}
                    <path d="M 68 108 Q 100 138 132 108 Q 132 112 130 116 Q 100 138 70 116 Q 68 112 68 108 Z" fill="#1a1a1a" />
                    {/* 이빨 (위) */}
                    <rect x="74" y="113" width="7" height="10" fill="white" />
                    <rect x="83" y="114" width="7" height="11" fill="white" />
                    <rect x="92" y="115" width="7" height="12" fill="white" />
                    <rect x="101" y="115" width="7" height="12" fill="white" />
                    <rect x="110" y="114" width="7" height="11" fill="white" />
                    <rect x="119" y="113" width="7" height="10" fill="white" />
                    {/* 수염 */}
                    <line x1="48" y1="98" x2="68" y2="100" stroke="#3a3a3a" strokeWidth="1" />
                    <line x1="48" y1="105" x2="68" y2="105" stroke="#3a3a3a" strokeWidth="1" />
                    <line x1="48" y1="113" x2="68" y2="110" stroke="#3a3a3a" strokeWidth="1" />
                    <line x1="132" y1="100" x2="152" y2="98" stroke="#3a3a3a" strokeWidth="1" />
                    <line x1="132" y1="105" x2="152" y2="105" stroke="#3a3a3a" strokeWidth="1" />
                    <line x1="132" y1="110" x2="152" y2="113" stroke="#3a3a3a" strokeWidth="1" />
                    {/* 발 */}
                    <ellipse cx="72" cy="218" rx="20" ry="11" fill="#6b6258" />
                    <ellipse cx="128" cy="218" rx="20" ry="11" fill="#6b6258" />
                    {/* 발톱 */}
                    <line x1="58" y1="220" x2="56" y2="227" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="65" y1="223" x2="64" y2="230" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="72" y1="225" x2="72" y2="232" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="79" y1="223" x2="80" y2="230" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="86" y1="220" x2="88" y2="227" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="114" y1="220" x2="112" y2="227" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="121" y1="223" x2="120" y2="230" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="128" y1="225" x2="128" y2="232" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="135" y1="223" x2="136" y2="230" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="142" y1="220" x2="144" y2="227" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                )}
              </div>
            </div>

            {/* 정보 영역 */}
            <div className="px-6 pb-4 relative z-10">
              {/* 라벨 + 시리얼 번호 (한 줄) */}
              <div className="flex items-center justify-between mb-1">
                <p className="text-[11px] text-gray-700 font-medium">모바일운전면허 확인서비스</p>
                <p className="text-sm font-bold text-gray-900 tracking-wide">{idInfo.serialNumber}</p>
              </div>

              {/* 이름 (밑줄 포함) */}
              <p className="text-2xl font-black text-gray-900 mb-2 inline-block border-b-2 border-gray-900 pb-0.5">
                {idInfo.name}
              </p>

              {/* 면허번호 + 토글 (토글 끄면 뒷자리 블러) */}
              <div className="flex items-center justify-between mb-3 mt-1">
                <p className="text-2xl font-black text-gray-900 tracking-wide flex items-center">
                  {(() => {
                    // "696969- 747474" 형식에서 "-" 기준으로 앞/뒤 분리
                    const parts = idInfo.licenseNumber.split('-');
                    const front = parts[0] || idInfo.licenseNumber;
                    const back = parts[1] || '';
                    return (
                      <>
                        <span>{front}{back && '-'}</span>
                        {back && (
                          <span
                            className={`ml-1 transition-all duration-300 ${
                              !toggleOn ? 'blur-md select-none' : ''
                            }`}
                          >
                            {back}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </p>
                <button
                  onClick={() => setToggleOn(!toggleOn)}
                  className={`w-14 h-7 rounded-full relative flex-shrink-0 btn-tap`}
                  style={{
                    backgroundColor: toggleOn ? '#0f172a' : '#cbd5e1',
                    boxShadow: toggleOn 
                      ? 'inset 0 1px 3px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.05)' 
                      : 'inset 0 1px 3px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.03)',
                    transition: 'background-color 0.25s ease',
                  }}
                  aria-label={toggleOn ? '정보 가리기' : '정보 보이기'}
                >
                  <div
                    className="absolute top-0.5 w-6 h-6 bg-white rounded-full toggle-thumb"
                    style={{
                      left: toggleOn ? 'calc(100% - 26px)' : '2px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2), 0 0 0 0.5px rgba(0,0,0,0.05)',
                    }}
                  ></div>
                </button>
              </div>

              {/* 발급일자 */}
              <p className="text-sm font-semibold text-gray-900 mb-2">{idInfo.issueDate}</p>

              {/* 주소 (토글 끄면 상세주소 블러) */}
              <div className="text-sm text-gray-900 mb-4 leading-relaxed">
                <p>{idInfo.address1}</p>
                <p
                  className={`transition-all duration-300 ${
                    !toggleOn ? 'blur-md select-none' : ''
                  }`}
                >
                  {idInfo.address2}
                </p>
              </div>

              {/* 법적 효력 안내 */}
              <div className="flex items-end justify-between">
                <p className="text-sm text-gray-900">법적 효력 안내</p>
                <p className="text-base font-bold text-gray-900">{idInfo.legalDate}</p>
              </div>
            </div>

            {/* QR 정보 표시 */}
            <div className="border-t border-gray-200 py-4 text-center bg-white relative z-10">
              <button
                onClick={() => setShowQRModal(true)}
                className="text-base font-bold text-gray-900 active:text-gray-600"
              >
                QR정보 표시
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 결제수단 등록하기 (검은색 배너) */}
      <div className="px-3 pt-3 pb-3">
        <button
          className="w-full text-white rounded-xl py-4 text-base font-bold btn-tap relative overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #1f2937 0%, #111827 100%)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
        >
          {/* 미세한 광택 라인 */}
          <span className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></span>
          결제수단등록하기
        </button>
      </div>

      {/* 페이지 인디케이터 (3개의 점 - 카드 슬라이더) */}
      <div className="flex justify-center gap-2 pb-2">
        <div className="w-2 h-2 rounded-full bg-gray-900"></div>
        <div className="w-2 h-2 rounded-full bg-gray-300"></div>
        <div className="w-2 h-2 rounded-full bg-gray-300"></div>
      </div>

      {/* 하단 다음 카드 미리보기 */}
      <div className="flex-1 px-3 pb-3">
        <div className="bg-white rounded-t-2xl shadow-sm h-14 grid grid-cols-3 items-center px-4 opacity-50">
          <span className="text-xs text-gray-500 text-center">운전면허</span>
          <span className="text-xs text-gray-500 text-center">주민등록</span>
          <span className="text-xs text-gray-500 text-center">스마트티켓</span>
        </div>
      </div>

      {/* ====== 정보 편집 모달 ====== */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 modal-fade-in">
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col modal-slide-up"
            style={{
              boxShadow: '0 -10px 40px rgba(0, 0, 0, 0.15)',
            }}
          >
            {/* 모달 헤더 - 핸들바 */}
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="w-10 h-1 bg-gray-300 rounded-full"></div>
            </div>
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">신분증 정보 편집</h2>
              <button onClick={() => setShowEditModal(false)} className="p-1 btn-tap">
                <X className="w-6 h-6 text-gray-500" strokeWidth={2} />
              </button>
            </div>

            {/* 모달 내용 - 스크롤 */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* 사진 변경 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">사진</label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-24 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
                    {editForm.photo ? (
                      <img src={editForm.photo} alt="미리보기" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-8 h-8 text-gray-400" />
                    )}
                  </div>
                  <label className="flex-1 cursor-pointer">
                    <div className="bg-blue-50 text-blue-600 text-center py-3 rounded-lg font-semibold text-sm border border-blue-200 active:bg-blue-100">
                      📷 사진 업로드
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {editForm.photo && (
                    <button
                      onClick={() => setEditForm({ ...editForm, photo: null })}
                      className="text-sm text-red-500 px-2"
                    >
                      삭제
                    </button>
                  )}
                </div>
              </div>

              {/* 이름 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">이름</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="이름"
                />
              </div>

              {/* 주민번호(면허번호) */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">주민번호 / 면허번호</label>
                <input
                  type="text"
                  value={editForm.licenseNumber}
                  onChange={(e) => setEditForm({ ...editForm, licenseNumber: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="000000- 000000"
                />
              </div>

              {/* 시리얼 번호 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">시리얼 번호</label>
                <input
                  type="text"
                  value={editForm.serialNumber}
                  onChange={(e) => setEditForm({ ...editForm, serialNumber: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="00-00-000000-00"
                />
              </div>

              {/* 발급일자 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">발급일자</label>
                <input
                  type="text"
                  value={editForm.issueDate}
                  onChange={(e) => setEditForm({ ...editForm, issueDate: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="0000.00.00"
                />
              </div>

              {/* 주소 1 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">주소 (시/구)</label>
                <input
                  type="text"
                  value={editForm.address1}
                  onChange={(e) => setEditForm({ ...editForm, address1: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="00광역시 0구"
                />
              </div>

              {/* 주소 2 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">상세주소</label>
                <input
                  type="text"
                  value={editForm.address2}
                  onChange={(e) => setEditForm({ ...editForm, address2: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="00로 000 000동 000호"
                />
              </div>

              {/* 법적 효력 날짜 */}
              <div>
                <label className="text-sm font-bold text-gray-700 mb-2 block">법적 효력 날짜</label>
                <input
                  type="text"
                  value={editForm.legalDate}
                  onChange={(e) => setEditForm({ ...editForm, legalDate: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 transition-all"
                  placeholder="0000.00.00"
                />
              </div>
            </div>

            {/* 모달 푸터 - 저장 버튼 */}
            <div className="p-5 border-t border-gray-100 grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="py-3.5 rounded-xl border border-gray-200 text-gray-700 font-semibold btn-tap"
                style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
              >
                취소
              </button>
              <button
                onClick={saveEdit}
                className="py-3.5 rounded-xl text-white font-bold btn-tap relative overflow-hidden"
                style={{
                  background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)',
                  boxShadow: '0 2px 6px rgba(220,38,38,0.25), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}
              >
                <span className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></span>
                저장
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====== QR 정보 표시 모달 ====== */}
      {showQRModal && (
        <div className="fixed inset-0 bg-gray-50 z-50 flex flex-col overflow-y-auto modal-fade-in protected-screen">
          {/* 상단 헤더 */}
          <div className="bg-white px-4 pt-3 pb-0 flex-shrink-0">
            <div className="flex items-center justify-between h-12 relative">
              <button onClick={() => setShowQRModal(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 btn-tap">
                <ArrowLeft className="w-5 h-5 text-blue-500" strokeWidth={2.5} />
              </button>
              <h1 className="text-xl font-bold text-gray-900 absolute left-1/2 -translate-x-1/2">모바일신분증</h1>
              <div className="flex items-center gap-3">
                <Zap className="w-5 h-5 text-gray-700" strokeWidth={2} fill="currentColor" />
                <Settings className="w-6 h-6 text-gray-700" strokeWidth={2} />
              </div>
            </div>

            {/* 탭 메뉴 */}
            <div className="grid grid-cols-3 mt-2">
              {[
                { name: '운전면허', badge: true },
                { name: '주민등록', badge: true },
                { name: '스마트티켓', badge: false },
              ].map((tab) => (
                <div key={tab.name} className="relative pb-3 pt-2 flex items-center justify-center gap-1">
                  <span className={`text-base font-bold ${tab.name === '운전면허' ? 'text-gray-900' : 'text-gray-400'}`}>
                    {tab.name}
                  </span>
                  {tab.badge && (
                    <span className="text-[8px] leading-[9px] text-gray-500 bg-gray-100 rounded px-1 py-0.5 text-center">
                      확인<br />서비스
                    </span>
                  )}
                  {tab.name === '운전면허' && (
                    <div className="absolute bottom-0 left-4 right-4 h-[3px] bg-gray-900 rounded-full"></div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 카드 본체 */}
          <div className="px-3 pt-3 pb-3">
            <div
              className="bg-white rounded-2xl overflow-hidden border border-gray-100 card-enter"
              style={{
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.06), 0 12px 24px rgba(59, 130, 246, 0.04)',
              }}
            >
              {/* 파란 경고 띠 (마퀴) */}
              <div className="bg-blue-600 text-white text-[11px] py-1.5 font-medium overflow-hidden whitespace-nowrap">
                <div className="inline-flex" style={{ animation: 'marqueeSlide 9s linear infinite' }}>
                  <span className="px-6">등록증 이미지 위변조 및 부정 사용 금지 (위반시 3년 이하의 징역 또는 3천만원 이하의 벌금)</span>
                  <span className="px-6">등록증 이미지 위변조 및 부정 사용 금지 (위반시 3년 이하의 징역 또는 3천만원 이하의 벌금)</span>
                </div>
              </div>

              {/* === 큰 사진 영역 (원본처럼 카드의 위쪽 절반 차지) === */}
              <div className="relative bg-white overflow-hidden">
                {/* 홀로그램 배경 */}
                <div className="absolute inset-0">
                  <svg viewBox="0 0 400 380" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
                    <defs>
                      <linearGradient id="qrModalBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#f0fdfa" />
                        <stop offset="100%" stopColor="#eff6ff" />
                      </linearGradient>
                    </defs>
                    <rect width="400" height="380" fill="url(#qrModalBaseGrad)" />
                    {/* 좌측 동심원 (위) */}
                    <g opacity="0.5">
                      {[...Array(20)].map((_, i) => (
                        <circle key={`qmL1-${i}`} cx="50" cy="100" r={5 + i * 6} fill="none" stroke="#5eead4" strokeWidth="0.4" />
                      ))}
                    </g>
                    {/* 좌측 동심원 (아래) */}
                    <g opacity="0.5">
                      {[...Array(20)].map((_, i) => (
                        <circle key={`qmL2-${i}`} cx="50" cy="280" r={5 + i * 6} fill="none" stroke="#67e8f9" strokeWidth="0.4" />
                      ))}
                    </g>
                    {/* 우측 동심원 + 촛불 */}
                    <g opacity="0.55">
                      {[...Array(28)].map((_, i) => (
                        <circle key={`qmR-${i}`} cx="350" cy="190" r={5 + i * 5} fill="none" stroke="#7dd3fc" strokeWidth="0.4" />
                      ))}
                    </g>
                    {/* 촛불 빛줄기 */}
                    <g opacity="0.7">
                      {[...Array(16)].map((_, i) => {
                        const angle = (i * 22.5 - 90) * Math.PI / 180;
                        const x2 = 350 + Math.cos(angle) * 22;
                        const y2 = 190 + Math.sin(angle) * 22;
                        return <line key={`qmRay-${i}`} x1="350" y1="190" x2={x2} y2={y2} stroke="#67e8f9" strokeWidth="0.5" />;
                      })}
                    </g>
                    <ellipse cx="350" cy="188" rx="4" ry="9" fill="#fbbf24" opacity="0.9" />
                    <ellipse cx="350" cy="189" rx="2" ry="6" fill="#fef08a" opacity="0.95" />
                  </svg>
                </div>

                {/* 우측 발급일 (세로) - 실시간 갱신 */}
                <div className="absolute top-3 right-2 text-[10px] text-gray-700 font-semibold z-10" style={{ writingMode: 'vertical-rl' }}>
                  {formatDateTime(currentTime)}
                </div>

                {/* 사진 (큰 사이즈, aspect 4:5) */}
                <div className="relative z-10 px-12 pt-4 pb-3">
                  <div
                    className="aspect-[4/5] flex items-center justify-center overflow-hidden relative"
                    style={{
                      background: 'linear-gradient(135deg, #ffffff 0%, #fafbff 50%, #f8fafc 100%)',
                      boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.6), inset 0 1px 4px rgba(0, 0, 0, 0.04), 0 2px 6px rgba(59, 130, 246, 0.05)',
                    }}
                  >
                    {/* 광택 띠 1 (메인) */}
                    <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 w-[45%] -skew-x-12"
                        style={{
                          right: '-50%',
                          background: 'linear-gradient(90deg, transparent 0%, rgba(96,165,250,0.0) 15%, rgba(96,165,250,0.5) 45%, rgba(219,234,254,0.7) 55%, rgba(96,165,250,0.5) 65%, rgba(96,165,250,0.0) 85%, transparent 100%)',
                          animation: 'shineSlide 2.8s ease-in-out infinite',
                          mixBlendMode: 'overlay',
                        }}
                      />
                    </div>
                    {/* 광택 띠 2 (서브) */}
                    <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 w-[30%] -skew-x-6"
                        style={{
                          right: '-40%',
                          background: 'linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.0) 30%, rgba(168,85,247,0.2) 50%, rgba(168,85,247,0.0) 70%, transparent 100%)',
                          animation: 'shineSlide 4.2s ease-in-out infinite',
                          animationDelay: '1.4s',
                        }}
                      />
                    </div>
                    {/* 모서리 보안 마크 */}
                    <div className="absolute top-1 left-1 w-1.5 h-1.5 z-30">
                      <div className="w-full h-full border-l border-t border-blue-300 opacity-50"></div>
                    </div>
                    <div className="absolute top-1 right-1 w-1.5 h-1.5 z-30">
                      <div className="w-full h-full border-r border-t border-blue-300 opacity-50"></div>
                    </div>
                    <div className="absolute bottom-1 left-1 w-1.5 h-1.5 z-30">
                      <div className="w-full h-full border-l border-b border-blue-300 opacity-50"></div>
                    </div>
                    <div className="absolute bottom-1 right-1 w-1.5 h-1.5 z-30">
                      <div className="w-full h-full border-r border-b border-blue-300 opacity-50"></div>
                    </div>
                    {idInfo.photo ? (
                      <img src={idInfo.photo} alt="신분증 사진" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-gray-300 text-center text-sm no-select">사진 영역</div>
                    )}
                  </div>
                </div>
              </div>

              {/* === 정보 + QR 가로 분할 영역 === */}
              <div className="px-5 pt-5 pb-3 flex gap-3">
                {/* 왼쪽: 텍스트 정보 */}
                <div className="flex-1 flex flex-col">
                  <p className="text-[11px] text-gray-700 font-medium mb-3">모바일운전면허 확인서비스</p>
                  <p className="text-3xl font-black text-gray-900 mb-6">
                    {idInfo.name}
                  </p>
                  <p className="text-2xl font-black text-gray-900 mb-3">2069.69.69.</p>
                  <p className="text-base text-gray-900">1종보통</p>
                </div>

                {/* 오른쪽: QR 코드 */}
                <div className="flex flex-col items-center flex-shrink-0">
                  {/* QR 코드 - 입체감 있는 컨테이너 */}
                  <div
                    className="bg-white p-2 rounded-md relative"
                    style={{
                      boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.05)',
                    }}
                  >
                    <div
                      className="grid"
                      style={{
                        gridTemplateColumns: 'repeat(21, 1fr)',
                        gridTemplateRows: 'repeat(21, 1fr)',
                        width: '140px',
                        height: '140px',
                        gap: '0',
                      }}
                    >
                      {QR_MATRIX.flat().map((cell, idx) => (
                        <div
                          key={idx}
                          style={{
                            backgroundColor: cell ? '#0a0a0a' : '#ffffff',
                          }}
                        />
                      ))}
                    </div>
                    {/* QR 위 미세 광택 */}
                    <div
                      className="absolute inset-0 pointer-events-none rounded-md"
                      style={{
                        background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 40%, transparent 60%, rgba(0,0,0,0.02) 100%)',
                      }}
                    ></div>
                  </div>

                  {/* 진행 바 + 카운트다운 */}
                  <div className="w-[140px] mt-3">
                    <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden relative">
                      <div
                        className="h-full rounded-full transition-all duration-1000 ease-linear"
                        style={{
                          width: `${(qrTimer / 30) * 100}%`,
                          background: qrTimer <= 5
                            ? 'linear-gradient(90deg, #ef4444 0%, #f87171 50%, #ef4444 100%)'
                            : 'linear-gradient(90deg, #60a5fa 0%, #3b82f6 50%, #60a5fa 100%)',
                          backgroundSize: '200% 100%',
                          animation: 'barFlow 2s linear infinite',
                          boxShadow: qrTimer <= 5
                            ? '0 0 8px rgba(239, 68, 68, 0.5)'
                            : '0 0 6px rgba(59, 130, 246, 0.4)',
                        }}
                      ></div>
                    </div>
                    <p className="text-center text-xs text-gray-600 mt-2">
                      남은시간{' '}
                      <span
                        className="font-bold"
                        style={{
                          color: qrTimer <= 5 ? '#ef4444' : '#3b82f6',
                          animation: qrTimer <= 5 ? 'urgentPulse 1s ease-in-out infinite' : 'none',
                          display: 'inline-block',
                        }}
                      >
                        {qrTimer}초
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* === 법적효력 안내 + 바코드보기 (가로 분할) === */}
              <div className="px-5 pb-4 flex justify-between items-center">
                <button className="flex items-center gap-1 text-sm text-gray-700 active:text-gray-500">
                  <span>법적 효력 안내</span>
                  <span className="text-gray-400">›</span>
                </button>
                <button className="flex items-center gap-1.5 text-sm text-gray-700 active:text-gray-500">
                  <svg width="22" height="16" viewBox="0 0 22 16" fill="currentColor">
                    <rect x="0" y="0" width="1.5" height="16" />
                    <rect x="2.5" y="0" width="1" height="16" />
                    <rect x="4.5" y="0" width="2" height="16" />
                    <rect x="8" y="0" width="1" height="16" />
                    <rect x="10.5" y="0" width="1.5" height="16" />
                    <rect x="13.5" y="0" width="1" height="16" />
                    <rect x="15.5" y="0" width="2" height="16" />
                    <rect x="19" y="0" width="1" height="16" />
                  </svg>
                  <span>바코드 보기</span>
                </button>
              </div>

              {/* 상세정보 표시 */}
              <div className="border-t border-gray-200 py-4 text-center bg-white">
                <button className="text-base font-bold text-gray-900">상세정보 표시</button>
              </div>
            </div>
          </div>

          {/* 결제수단 등록하기 */}
          <div className="px-3 pb-3">
            <button
              className="w-full text-white rounded-xl py-4 text-base font-bold btn-tap relative overflow-hidden"
              style={{
                background: 'linear-gradient(180deg, #1f2937 0%, #111827 100%)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.1)',
              }}
            >
              <span className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></span>
              결제수단등록하기
            </button>
          </div>

          {/* 하단 탭바 */}
          <div className="bg-white border-t border-gray-100 grid grid-cols-3 py-3 mt-auto">
            <button className="text-sm text-gray-600 font-medium btn-tap py-1">사용처</button>
            <button className="text-sm text-gray-600 font-medium btn-tap py-1">결제내역</button>
            <button className="text-sm text-gray-600 font-medium btn-tap py-1">설정</button>
          </div>
        </div>
      )}

      {/* 🚫 ====== 캡쳐 차단 경고 모달 ====== */}
      {showCaptureWarning && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-6"
          style={{
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div
            className="bg-white rounded-3xl px-7 py-8 max-w-sm w-full text-center"
            style={{
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.4)',
              animation: 'cardEnter 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both',
            }}
          >
            {/* 경고 아이콘 */}
            <div
              className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.2)',
                animation: 'softPulse 1.5s ease-in-out infinite',
              }}
            >
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 22h20L12 2z" />
                <line x1="12" y1="9" x2="12" y2="14" />
                <circle cx="12" cy="18" r="0.5" fill="#dc2626" />
              </svg>
            </div>

            {/* 메시지 */}
            <h2 className="text-xl font-black text-gray-900 mb-2">
              캡처할 수 없습니다
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              개인정보 보호를 위해<br />
              모바일 신분증 화면은 캡처할 수 없습니다.
            </p>

            {/* 보안 정보 */}
            <div
              className="rounded-xl px-4 py-3 mb-6 text-left"
              style={{
                background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
              }}
            >
              <div className="flex items-start gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <p className="text-xs text-gray-600 leading-relaxed">
                  화면 캡처, 녹화, 인쇄, 외부 공유는<br />
                  관련 법령에 따라 제한됩니다.
                </p>
              </div>
            </div>

            {/* 확인 버튼 */}
            <button
              onClick={() => setShowCaptureWarning(false)}
              className="w-full text-white rounded-xl py-3.5 text-base font-bold btn-tap relative overflow-hidden"
              style={{
                background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)',
                boxShadow: '0 2px 6px rgba(220,38,38,0.25), inset 0 1px 0 rgba(255,255,255,0.15)',
              }}
            >
              <span className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></span>
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}