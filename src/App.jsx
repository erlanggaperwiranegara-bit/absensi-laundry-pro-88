import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, Clock, LogOut, CheckCircle, XCircle, Users, Store, FileText, 
  Settings, Navigation, Map, Edit3, X, Save, ShieldCheck, Check, Plus, Trash2,
  Camera, History, Home, User, Menu, ChevronRight, Fingerprint, Eye, EyeOff,
  Briefcase, Download, RotateCcw, Award, Percent, RefreshCw, AlertCircle, Key
} from 'lucide-react';

// --- DATA AWAL SIMULASI (Multi-Bulan untuk Testing Arsip Tahunan) ---
const INITIAL_USERS = [
  { id: 101, name: 'Super Admin', pin: '8888', role: 'admin', branchId: null },
  { id: 102, name: 'Budi (Pekayon)', pin: '1111', role: 'karyawan', branchId: 1 },
  { id: 103, name: 'Siti (Caman)', pin: '2222', role: 'karyawan', branchId: 2 },
  { id: 104, name: 'Andi (Patriot)', pin: '3333', role: 'karyawan', branchId: 3 }
];

const INITIAL_BRANCHES = [
  { id: 1, name: 'Laundry Pro 88 Pekayon', lat: -6.262500, lng: 106.980000, radius: 50 },
  { id: 2, name: 'Laundry Pro 88 Caman', lat: -6.250000, lng: 106.950000, radius: 100 },
  { id: 3, name: 'Laundry Pro 88 Patriot', lat: -6.230000, lng: 106.970000, radius: 75 }
];

const INITIAL_ATTENDANCES = [
  // LOG BULAN JUNI 2026 (Bulan Ini)
  { 
    id: 1, 
    userName: 'Budi (Pekayon)', 
    type: 'Masuk', 
    time: '07:55', 
    date: '22 Jun 2026', 
    monthYear: '2026-06',
    distance: 12, 
    branchName: 'Laundry Pro 88 Pekayon', 
    status: 'Tepat Waktu', 
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60' 
  },
  { 
    id: 2, 
    userName: 'Siti (Caman)', 
    type: 'Masuk', 
    time: '08:15', 
    date: '22 Jun 2026', 
    monthYear: '2026-06',
    distance: 8, 
    branchName: 'Laundry Pro 88 Caman', 
    status: 'Terlambat', 
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=60' 
  },
  { 
    id: 3, 
    userName: 'Andi (Patriot)', 
    type: 'Masuk', 
    time: '07:48', 
    date: '21 Jun 2026', 
    monthYear: '2026-06',
    distance: 25, 
    branchName: 'Laundry Pro 88 Patriot', 
    status: 'Tepat Waktu', 
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=60' 
  },
  // LOG ARSIP BULAN MEI 2026 (Bulan Lalu)
  { 
    id: 4, 
    userName: 'Budi (Pekayon)', 
    type: 'Masuk', 
    time: '07:50', 
    date: '18 Mei 2026', 
    monthYear: '2026-05',
    distance: 15, 
    branchName: 'Laundry Pro 88 Pekayon', 
    status: 'Tepat Waktu', 
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60' 
  },
  { 
    id: 5, 
    userName: 'Budi (Pekayon)', 
    type: 'Masuk', 
    time: '07:53', 
    date: '19 Mei 2026', 
    monthYear: '2026-05',
    distance: 14, 
    branchName: 'Laundry Pro 88 Pekayon', 
    status: 'Tepat Waktu', 
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60' 
  },
  { 
    id: 6, 
    userName: 'Siti (Caman)', 
    type: 'Masuk', 
    time: '07:58', 
    date: '19 Mei 2026', 
    monthYear: '2026-05',
    distance: 10, 
    branchName: 'Laundry Pro 88 Caman', 
    status: 'Tepat Waktu', 
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=60' 
  }
];

// --- FUNGSI UTAS BANTU STORAGE (MENCEGAH CRASH DI WEB SANDBOX/INCOGNITO) ---
const safeLocalStorage = {
  getItem: (key, fallback) => {
    try {
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : fallback;
    } catch (e) {
      console.warn("Storage diblokir oleh browser. Menggunakan data runtime.", e);
      return fallback;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn("Gagal menyimpan ke storage.", e);
    }
  }
};

// --- FUNGSI HAVERSINE (Kalkulasi Geofencing Presisi) ---
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Radius bumi dalam meter
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c); 
}

export default function App() {
  // Global States (Dipusatkan di App agar admin & karyawan saling sinkron)
  const [users, setUsers] = useState(() => safeLocalStorage.getItem('lp88_users', INITIAL_USERS));
  const [branches, setBranches] = useState(() => safeLocalStorage.getItem('lp88_branches', INITIAL_BRANCHES));
  const [attendances, setAttendances] = useState(() => safeLocalStorage.getItem('lp88_attendances', INITIAL_ATTENDANCES));

  const [user, setUser] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showPin, setShowPin] = useState(false);

  // KUSTOM DIALOG DAN TOAST OVERLAY (PENGGANTI NATIVE ALERT/CONFIRM)
  const [customDialog, setCustomDialog] = useState({
    isOpen: false,
    type: 'alert', // 'alert' | 'confirm'
    title: '',
    message: '',
    onConfirm: null
  });

  const showSystemAlert = (title, message) => {
    setCustomDialog({
      isOpen: true,
      type: 'alert',
      title,
      message,
      onConfirm: null
    });
  };

  const showSystemConfirm = (title, message, onConfirm) => {
    setCustomDialog({
      isOpen: true,
      type: 'confirm',
      title,
      message,
      onConfirm
    });
  };

  const closeSystemDialog = () => {
    setCustomDialog(prev => ({ ...prev, isOpen: false }));
  };

  // Sync to Storage
  useEffect(() => {
    safeLocalStorage.setItem('lp88_users', users);
  }, [users]);

  useEffect(() => {
    safeLocalStorage.setItem('lp88_branches', branches);
  }, [branches]);

  useEffect(() => {
    safeLocalStorage.setItem('lp88_attendances', attendances);
  }, [attendances]);

  const handleLogin = (e) => {
    if (e) e.preventDefault();
    const foundUser = users.find(u => u.pin === pinInput);
    if (foundUser) {
      setUser(foundUser);
      setPinInput('');
      setLoginError('');
    } else {
      setLoginError('PIN yang Anda masukkan salah.');
      setPinInput('');
    }
  };

  const handleKeypadPress = (val) => {
    if (pinInput.length < 4) {
      setPinInput(prev => prev + val);
    }
  };

  const handleKeypadClear = () => {
    setPinInput('');
  };

  const handleKeypadBackspace = () => {
    setPinInput(prev => prev.slice(0, -1));
  };

  // Login otomatis jika pin mencapai 4 digit
  useEffect(() => {
    if (pinInput.length === 4) {
      const foundUser = users.find(u => u.pin === pinInput);
      if (foundUser) {
        setUser(foundUser);
        setPinInput('');
        setLoginError('');
      } else {
        setLoginError('PIN salah! Silakan coba lagi.');
        setPinInput('');
      }
    }
  }, [pinInput, users]);

  // Ambil data admin terbaru dari state untuk info login dinamis
  const activeAdminUser = users.find(u => u.role === 'admin') || { pin: '8888' };
  const activeKaryawanUser = users.find(u => u.id === 102) || { pin: '1111' };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans relative overflow-hidden">
        {/* Latar Belakang Desain Premium */}
        <div className="absolute top-[-20%] left-[-20%] w-[500px] h-[500px] bg-blue-600 rounded-full mix-blend-screen filter blur-[150px] opacity-20"></div>
        <div className="absolute bottom-[-20%] right-[-20%] w-[500px] h-[500px] bg-indigo-500 rounded-full mix-blend-screen filter blur-[150px] opacity-20"></div>
        
        <div className="max-w-md w-full bg-slate-900/80 backdrop-blur-3xl rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden border border-slate-800 relative z-10 p-6 md:p-8 flex flex-col items-center">
          
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(59,130,246,0.4)] border border-white/10">
            <Fingerprint size={32} className="text-white" strokeWidth={1.5} />
          </div>
          
          <h1 className="text-2xl font-black text-white mb-1 tracking-tight text-center">Laundry Pro 88</h1>
          <p className="text-slate-400 font-semibold text-xs mb-6 text-center uppercase tracking-widest">Sistem Absensi Kehadiran Geofence</p>
          
          <form onSubmit={(e) => e.preventDefault()} className="w-full space-y-6">
            <div className="relative">
              <div className="flex justify-between items-center mb-2 px-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Masukkan 4-Digit PIN</span>
                <button 
                  type="button" 
                  onClick={() => setShowPin(!showPin)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <input
                type={showPin ? "text" : "password"}
                pattern="[0-9]*"
                inputMode="numeric"
                maxLength="4"
                readOnly
                className="block w-full text-center text-3xl tracking-[0.6em] py-3 bg-slate-950 border border-slate-800 rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all outline-none font-mono text-white shadow-inner placeholder:text-slate-800 cursor-default"
                value={pinInput}
                placeholder="••••"
              />
            </div>
            
            {loginError && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold animate-shake">
                <XCircle size={14} className="shrink-0" /> {loginError}
              </div>
            )}
            
            {/* Keypad Virtual Premium */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeypadPress(num.toString())}
                  className="py-4 bg-slate-800/40 text-white font-bold text-xl rounded-xl border border-slate-800 hover:bg-slate-800 transition active:scale-95"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={handleKeypadClear}
                className="py-4 text-rose-400 font-bold text-xs uppercase rounded-xl hover:bg-rose-500/10 transition active:scale-95 border border-transparent"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleKeypadPress('0')}
                className="py-4 bg-slate-800/40 text-white font-bold text-xl rounded-xl border border-slate-800 hover:bg-slate-800 transition active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleKeypadBackspace}
                className="py-4 text-slate-400 font-bold text-sm rounded-xl hover:bg-slate-800 transition active:scale-95 flex items-center justify-center border border-transparent"
              >
                Hapus
              </button>
            </div>
          </form>
          
          <div className="mt-8 pt-5 border-t border-slate-800 w-full flex flex-col gap-2">
             <p className="text-center text-[10px] text-slate-500 uppercase tracking-widest font-bold">Akun Percobaan (Demo)</p>
             <div className="grid grid-cols-2 gap-2 text-[11px]">
               <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex justify-between items-center">
                 <span className="text-slate-400">Admin</span>
                 <span className="font-mono bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-bold">{activeAdminUser.pin}</span>
               </div>
               <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex justify-between items-center">
                 <span className="text-slate-400">Budi (Kry)</span>
                 <span className="font-mono bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-bold">{activeKaryawanUser.pin}</span>
               </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {user.role === 'admin' ? (
        <AdminDashboard 
          user={user}
          setUser={setUser}
          onLogout={() => setUser(null)} 
          attendances={attendances} 
          setAttendances={setAttendances}
          users={users} 
          setUsers={setUsers}
          branches={branches}
          setBranches={setBranches}
          showSystemAlert={showSystemAlert}
          showSystemConfirm={showSystemConfirm}
        />
      ) : (
        <EmployeeApp 
          user={user} 
          onLogout={() => setUser(null)} 
          attendances={attendances}
          setAttendances={setAttendances} 
          branches={branches}
        />
      )}

      {/* --- PREMIUM GLOBAL CUSTOM DIALOG --- */}
      {customDialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={closeSystemDialog}></div>
          <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl max-w-sm w-full text-center overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center mx-auto mb-4 text-indigo-400">
              <AlertCircle size={26} />
            </div>
            <h3 className="text-white font-black text-base mb-2">{customDialog.title}</h3>
            <p className="text-slate-400 text-xs font-semibold leading-relaxed mb-6">{customDialog.message}</p>
            
            <div className="flex gap-3 justify-center">
              {customDialog.type === 'confirm' ? (
                <>
                  <button 
                    onClick={closeSystemDialog}
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all"
                  >
                    Batal
                  </button>
                  <button 
                    onClick={() => {
                      if (customDialog.onConfirm) customDialog.onConfirm();
                      closeSystemDialog();
                    }}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
                  >
                    Ya, Lanjutkan
                  </button>
                </>
              ) : (
                <button 
                  onClick={closeSystemDialog}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all"
                >
                  Mengerti
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// --- APP INTERFACE KARYAWAN (Premium Mobile Wrapper) ---
function EmployeeApp({ user, onLogout, attendances, setAttendances, branches }) {
  const [activeTab, setActiveTab] = useState('home'); // home, history, profile
  const branch = branches.find(b => b.id === user.branchId) || { name: 'Tidak Ditugaskan', lat: 0, lng: 0, radius: 0 };

  // Filter riwayat khusus karyawan aktif
  const userHistory = attendances.filter(a => a.userName === user.name);

  return (
    <div className="min-h-screen bg-slate-950 flex justify-center font-sans md:py-8 md:px-4">
      {/* Phone Mockup Wrapper */}
      <div className="w-full max-w-[420px] bg-slate-900 md:rounded-[3rem] md:shadow-2xl overflow-hidden flex flex-col relative border-x-0 md:border-[10px] border-slate-800 md:h-[840px] text-white">
        
        {/* Dynamic Content */}
        <div className="flex-1 overflow-y-auto pb-24 bg-slate-900">
          {activeTab === 'home' && <TabHome user={user} branch={branch} setAttendances={setAttendances} />}
          {activeTab === 'history' && <TabHistory history={userHistory} />}
          {activeTab === 'profile' && <TabProfile user={user} branch={branch} onLogout={onLogout} />}
        </div>

        {/* Bottom Navigation */}
        <div className="absolute bottom-0 left-0 w-full bg-slate-900/90 backdrop-blur-md border-t border-slate-800 px-4 py-3 flex justify-around items-center rounded-b-[2.2rem] shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-40">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`flex flex-col items-center gap-1 p-2 transition-all ${activeTab === 'home' ? 'text-blue-500 scale-105' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <div className={`p-1 rounded-xl ${activeTab === 'home' ? 'bg-blue-500/10' : ''}`}>
              <Home size={22} strokeWidth={2.5} />
            </div>
            <span className="text-[10px] font-bold">Absen</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('history')} 
            className={`flex flex-col items-center gap-1 p-2 transition-all ${activeTab === 'history' ? 'text-blue-500 scale-105' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <div className={`p-1 rounded-xl ${activeTab === 'history' ? 'bg-blue-500/10' : ''}`}>
              <History size={22} strokeWidth={2.5} />
            </div>
            <span className="text-[10px] font-bold">Riwayat</span>
          </button>

          <button 
            onClick={() => setActiveTab('profile')} 
            className={`flex flex-col items-center gap-1 p-2 transition-all ${activeTab === 'profile' ? 'text-blue-500 scale-105' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <div className={`p-1 rounded-xl ${activeTab === 'profile' ? 'bg-blue-500/10' : ''}`}>
              <User size={22} strokeWidth={2.5} />
            </div>
            <span className="text-[10px] font-bold">Profil</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// --- SUB TAB KARYAWAN: HOME (ABSENSI) ---
function TabHome({ user, branch, setAttendances }) {
  const [gpsMode, setGpsMode] = useState('inside'); // inside, outside, real
  const [cameraMode, setCameraMode] = useState(false);
  const [absenType, setAbsenType] = useState(null); // 'Masuk' atau 'Pulang'
  
  // Status Absensi
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [currentCoords, setCurrentCoords] = useState({ lat: null, lng: null });
  const [calculatedDist, setCalculatedDist] = useState(0);

  // States untuk Media Stream Riil
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [cameraError, setCameraError] = useState(false);

  // Efek mematikan stream kamera jika overlay ditutup
  useEffect(() => {
    let activeStream = null;
    if (cameraMode && !capturedPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        .then(stream => {
          activeStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(err => {
          console.error("Gagal mendapatkan akses kamera riil:", err);
          setCameraError(true);
        });
    }

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => {
          track.stop();
          console.log("Kamera dimatikan secara bersih (safe resource cleanup)");
        });
      }
    };
  }, [cameraMode, capturedPhoto]);

  const initAbsen = (type) => {
    setAbsenType(type);
    setCapturedPhoto(null);
    setCameraError(false);
    setCameraMode(true);
  };

  // Ambil Tangkapan Layar dari Video
  const handleCapture = () => {
    if (cameraError) {
      // Fallback jika tidak ada akses kamera asli, pakai avatar acak
      setCapturedPhoto(`https://api.dicebear.com/7.x/adventurer/svg?seed=${user.name + Date.now()}`);
      return;
    }

    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 240;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      setCapturedPhoto(dataUrl);
    }
  };

  const processAbsen = () => {
    setCameraMode(false);
    setStatus('loading');
    setMessage('Menghubungkan GPS & Menganalisis Wajah...');

    // Lakukan pemrosesan koordinat
    const completeProcessing = (lat, lng) => {
      const dist = calculateDistance(lat, lng, branch.lat, branch.lng);
      setCalculatedDist(dist);

      setTimeout(() => {
        if (dist <= branch.radius) {
          // Penentuan Jam Kerja (misal masuk jam 08:00)
          const now = new Date();
          const curHour = now.getHours();
          const curMinute = now.getMinutes();
          let punctuality = 'Tepat Waktu';
          if (absenType === 'Masuk' && (curHour > 8 || (curHour === 8 && curMinute > 0))) {
            punctuality = 'Terlambat';
          }

          const currentMonthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

          setStatus('success');
          setMessage(`Absen ${absenType} Berhasil! (${punctuality})`);
          setAttendances(prev => [{
            id: Date.now(),
            userName: user.name,
            type: absenType,
            time: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            date: now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
            monthYear: currentMonthYear, // Metadata untuk agregasi pencarian per bulan
            distance: dist,
            branchName: branch.name,
            status: punctuality,
            photo: capturedPhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=60'
          }, ...prev]);
          
          setTimeout(() => setStatus('idle'), 3000);
        } else {
          setStatus('error');
          setMessage(`Absen Gagal! Anda berada ${dist} meter diluar radius aman ${branch.name}.`);
          setTimeout(() => setStatus('idle'), 4000);
        }
      }, 1500);
    };

    if (gpsMode === 'real') {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setCurrentCoords({ lat, lng });
          completeProcessing(lat, lng);
        },
        (error) => {
          console.error(error);
          // Fallback jika GPS asli ditolak
          const simLat = branch.lat + 0.00001;
          const simLng = branch.lng;
          setCurrentCoords({ lat: simLat, lng: simLng });
          completeProcessing(simLat, simLng);
        }
      );
    } else {
      // Model simulasi GPS
      let simLat, simLng;
      if (gpsMode === 'inside') {
        simLat = branch.lat + 0.00005; // ~5 meter
        simLng = branch.lng;
      } else {
        simLat = branch.lat + 0.00300; // ~330 meter jauhnya
        simLng = branch.lng;
      }
      setCurrentCoords({ lat: simLat, lng: simLng });
      completeProcessing(simLat, simLng);
    }
  };

  return (
    <div className="relative h-full flex flex-col justify-between">
      {/* Mini Profile Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-5 pt-8 rounded-b-[2rem] shadow-md">
        <div className="flex items-center gap-3.5 mb-4">
          <div className="w-12 h-12 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg shadow-lg border border-slate-700">
            {user.name.charAt(0)}
          </div>
          <div>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Selamat Bekerja,</p>
            <h2 className="text-lg font-black text-white">{user.name}</h2>
          </div>
        </div>
        
        <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2 text-slate-300">
            <Store size={15} className="text-blue-500 shrink-0"/>
            <span className="text-xs font-bold truncate">{branch.name}</span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-900 pt-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1 font-semibold"><MapPin size={12}/> Geofence: {branch.radius}m</span>
            <span className="font-mono font-bold text-indigo-400 text-xs">
              {new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col gap-4">
        {/* Kontrol GPS Mode (Simulasi / Asli) */}
        <div className="bg-slate-950 p-2 rounded-2xl border border-slate-800">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2 text-center">Gaya Penentuan GPS</p>
          <div className="grid grid-cols-3 gap-1.5">
            <button 
              onClick={() => setGpsMode('inside')} 
              className={`py-2 px-1 text-[10px] font-black rounded-xl transition-all ${gpsMode === 'inside' ? 'bg-emerald-500 text-white shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-300'}`}
            >
              GPS Di Kantor
            </button>
            <button 
              onClick={() => setGpsMode('outside')} 
              className={`py-2 px-1 text-[10px] font-black rounded-xl transition-all ${gpsMode === 'outside' ? 'bg-rose-500 text-white shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-300'}`}
            >
              GPS Di Rumah
            </button>
            <button 
              onClick={() => setGpsMode('real')} 
              className={`py-2 px-1 text-[10px] font-black rounded-xl transition-all flex items-center justify-center gap-0.5 ${gpsMode === 'real' ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-300'}`}
            >
              <Navigation size={10}/> GPS Asli
            </button>
          </div>
        </div>

        {/* Live status alert toast */}
        {status !== 'idle' && (
           <div className={`p-4 rounded-2xl border-l-4 flex items-start gap-3 animate-pulse ${
             status === 'loading' ? 'bg-blue-950/40 border-blue-500 text-blue-200' :
             status === 'success' ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200' :
             'bg-rose-950/40 border-rose-500 text-rose-200'
           }`}>
             {status === 'loading' && <Clock className="animate-spin shrink-0 text-blue-400 mt-0.5" size={20}/>}
             {status === 'success' && <CheckCircle className="shrink-0 text-emerald-400 mt-0.5" size={20}/>}
             {status === 'error' && <XCircle className="shrink-0 text-rose-400 mt-0.5" size={20}/>}
             <div className="text-xs">
               <p className="font-bold uppercase tracking-wider">{status === 'loading' ? 'Memproses' : status === 'success' ? 'Berhasil' : 'Pemberitahuan'}</p>
               <p className="font-semibold text-slate-300 mt-1">{message}</p>
             </div>
           </div>
        )}

        {/* Dynamic Canvas Geofence Radar */}
        <div className="flex-1 min-h-[160px] bg-slate-950/80 rounded-3xl border border-slate-800 flex flex-col items-center justify-center p-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-radial-grid opacity-10"></div>
          
          <div className="relative w-28 h-28 rounded-full border border-slate-800 flex items-center justify-center animate-pulse">
            <div className="absolute w-24 h-24 rounded-full border-2 border-indigo-500/20 animate-ping"></div>
            <div className="absolute w-16 h-16 rounded-full border border-indigo-500/30"></div>
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 z-10">
              <MapPin size={20} className="animate-bounce" />
            </div>
          </div>
          
          <div className="text-center mt-3 z-10">
            <h4 className="text-xs font-bold text-slate-400">Verifikasi Lokasi Aktif</h4>
            <p className="text-[10px] text-slate-500 font-medium mt-0.5">Sistem memantau jarak geofencing secara real-time</p>
          </div>
        </div>

        {/* Absen Buttons */}
        <div className="mt-auto space-y-3 pt-4">
          <button 
            onClick={() => initAbsen('Masuk')}
            disabled={status === 'loading' || !branch.id}
            className="group relative w-full h-24 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-3xl shadow-[0_8px_30px_rgb(59,130,246,0.3)] flex items-center justify-between px-6 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            <div className="flex flex-col items-start gap-1">
              <span className="text-xl font-black tracking-tight">Mulai Shift</span>
              <span className="text-[10px] text-blue-200 uppercase tracking-widest font-bold">Ambil Absen Masuk</span>
            </div>
            <div className="bg-white/15 p-3 rounded-2xl backdrop-blur-md">
              <Camera size={24} />
            </div>
          </button>

          <button 
            onClick={() => initAbsen('Pulang')}
            disabled={status === 'loading' || !branch.id}
            className="w-full py-4 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <LogOut size={16} className="text-slate-500" /> Selesai Shift (Absen Pulang)
          </button>
        </div>
      </div>

      {/* --- OVERLAY KAMERA & DETEKSI WAJAH --- */}
      {cameraMode && (
        <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-between p-6 animate-in zoom-in-95 duration-200">
          <div className="w-full flex justify-between items-center text-white pt-4">
            <span className="text-xs font-black tracking-widest text-blue-500 uppercase">Pindai Pengenalan Wajah</span>
            <button 
              onClick={() => setCameraMode(false)} 
              className="p-1.5 bg-slate-900 border border-slate-800 rounded-full text-slate-400 hover:text-white"
            >
              <X size={16}/>
            </button>
          </div>
          
          {/* Frame Kamera Screen */}
          <div className="relative w-64 h-80 rounded-[2.5rem] overflow-hidden bg-slate-900 border-2 border-slate-800 flex items-center justify-center">
            {/* Animasi Scan Line */}
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-500/10 via-indigo-500/5 to-transparent animate-scan z-10 pointer-events-none"></div>
            
            {/* Overlay Garis Target Wajah */}
            <div className="absolute inset-6 rounded-[2rem] border border-dashed border-white/20 z-10 pointer-events-none flex items-center justify-center">
              <div className="w-40 h-52 rounded-full border border-dashed border-blue-500/40"></div>
            </div>

            {capturedPhoto ? (
              <img src={capturedPhoto} alt="Captured" className="w-full h-full object-cover relative z-0" />
            ) : (
              <>
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className={`w-full h-full object-cover scale-x-[-1] ${cameraError ? 'hidden' : 'block'}`}
                />
                {cameraError && (
                  <div className="p-4 text-center text-slate-500">
                    <AlertCircle size={32} className="mx-auto mb-2 text-slate-600" />
                    <p className="text-xs font-bold text-slate-400">Kamera Fisik Tidak Aktif</p>
                    <p className="text-[10px] text-slate-500 mt-1">Menggunakan foto simulasi otomatis jika tombol Ambil ditekan.</p>
                  </div>
                )}
              </>
            )}
            
            <p className="absolute bottom-4 text-white/50 text-[10px] font-bold uppercase tracking-wider z-10">
              {capturedPhoto ? "Foto Terpilih" : "Posisikan Wajah Di Tengah"}
            </p>
          </div>

          <div className="w-full flex flex-col items-center gap-4 pb-4">
            <canvas ref={canvasRef} className="hidden" />
            
            {!capturedPhoto ? (
              <button 
                onClick={handleCapture}
                className="w-16 h-16 bg-white rounded-full flex items-center justify-center border-4 border-slate-800 active:scale-95 transition-transform"
              >
                <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white">
                  <Camera size={20}/>
                </div>
              </button>
            ) : (
              <div className="flex gap-4 w-full">
                <button 
                  onClick={() => setCapturedPhoto(null)}
                  className="flex-1 py-3 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl font-bold text-xs"
                >
                  Ulangi Foto
                </button>
                <button 
                  onClick={processAbsen}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-600/30"
                >
                  Gunakan & Kirim Absen
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// --- SUB TAB KARYAWAN: RIWAYAT ---
function TabHistory({ history }) {
  return (
    <div className="p-5 pt-8">
      <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
        <History size={20} className="text-blue-500"/> Riwayat Pribadi
      </h2>
      <div className="space-y-3">
        {history.length === 0 ? (
           <div className="text-center py-12 text-slate-600 bg-slate-950/40 rounded-2xl border border-slate-900">
             <AlertCircle className="mx-auto mb-2 text-slate-700" size={24} />
             <p className="text-xs font-bold">Belum ada riwayat absen hari ini</p>
           </div>
        ) : (
          history.map((log) => (
            <div key={log.id} className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-800">
                <img src={log.photo} alt="bukti" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 py-0.5 text-[8px] font-black rounded uppercase ${log.type === 'Masuk' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                    {log.type}
                  </span>
                  <span className="text-xs font-black text-slate-200">{log.time}</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-1">{log.branchName}</p>
                <p className="text-[9px] text-slate-500 mt-0.5">{log.date} • Jarak: {log.distance}m</p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-2 py-0.5 text-[9px] font-bold rounded-full ${log.status === 'Tepat Waktu' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                  {log.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// --- SUB TAB KARYAWAN: PROFIL ---
function TabProfile({ user, branch, onLogout }) {
  return (
    <div className="p-5 pt-8 h-full flex flex-col justify-between">
      <div>
        <h2 className="text-xl font-black text-white mb-5">Detail Akun</h2>
        
        <div className="bg-slate-950 rounded-3xl p-5 border border-slate-800 flex flex-col items-center text-center mb-5">
          <div className="w-20 h-20 bg-slate-900 border-2 border-slate-800 rounded-3xl flex items-center justify-center text-slate-500 mb-3 overflow-hidden shadow-lg">
            <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} alt="avatar" className="w-full h-full" />
          </div>
          <h3 className="text-base font-black text-white">{user.name}</h3>
          <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-full mt-2 inline-flex items-center gap-1 border border-blue-500/20">
            KRY-{user.id}
          </span>
        </div>

        <div className="bg-slate-950 rounded-2xl border border-slate-800 divide-y divide-slate-900">
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Cabang Penugasan</span>
            <span className="text-xs font-black text-slate-200 text-right max-w-[180px] truncate">{branch.name}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Akses Jabatan</span>
            <span className="text-xs font-black text-indigo-400 capitalize">{user.role}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">PIN Rahasia</span>
            <span className="text-xs font-mono font-black text-slate-300">••••</span>
          </div>
        </div>
      </div>

      <button 
        onClick={onLogout}
        className="mt-8 bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 font-black w-full py-3 rounded-2xl flex items-center justify-center gap-2 text-xs transition"
      >
        <LogOut size={16} /> Keluar Dari Sistem
      </button>
    </div>
  );
}

// --- KOMPONEN UTAMA DASHBOARD ADMIN (Responsive Desktop / Tablet) ---
function AdminDashboard({ 
  user, 
  setUser, 
  onLogout, 
  attendances, 
  setAttendances, 
  users, 
  setUsers, 
  branches, 
  setBranches,
  showSystemAlert,
  showSystemConfirm
}) {
  const [activeTab, setActiveTab] = useState('ringkasan'); 
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // MODAL STATES
  const [editingBranch, setEditingBranch] = useState(null);
  const [branchForm, setBranchForm] = useState({ name: '', lat: '', lng: '', radius: '' });
  const [showAddBranch, setShowAddBranch] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({ name: '', pin: '', branchId: '' });
  const [showAddUser, setShowAddUser] = useState(false);

  // ADMIN PIN UPDATE STATE
  const [showAdminPinModal, setShowAdminPinModal] = useState(false);
  const [newAdminPin, setNewAdminPin] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [showAdminPinVisible, setShowAdminPinVisible] = useState(false);

  // BARU: STATE EDIT ABSENSI (MODIFIKASI MANUAL ADMIN)
  const [editingAttendance, setEditingAttendance] = useState(null);
  const [attendanceForm, setAttendanceForm] = useState({
    userName: '',
    branchName: '',
    type: 'Masuk',
    time: '',
    date: '',
    distance: 0,
    status: 'Tepat Waktu'
  });

  // SEARCH AND FILTER STATES
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('');

  // BARU: SELEKTOR BULAN REKAP AKTIF (Format: "YYYY-MM")
  // Inisiasi default ke bulan Juni 2026 sebagai sampel simulasi aktif
  const [selectedMonthYear, setSelectedMonthYear] = useState('2026-06');

  const now = new Date();
  const currentYear = now.getFullYear();

  // Membangun daftar pilihan bulan secara dinamis dari arsip data yang ada
  const getAvailableMonths = () => {
    const months = new Set();
    // Selalu masukkan bulan berjalan saat ini
    months.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    // Ambil semua bulan unik dari riwayat kehadiran yang ada
    attendances.forEach(a => {
      if (a.monthYear) {
        months.add(a.monthYear);
      }
    });
    return Array.from(months).sort().reverse(); // Urutkan terbaru di atas
  };

  const monthYearLabel = (myStr) => {
    if (!myStr) return '';
    const [year, month] = myStr.split('-');
    const d = new Date(parseInt(year), parseInt(month) - 1, 1);
    return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  };

  // SINKRONISASI EDIT GEOLOKASI (CABANG)
  const openEditBranch = (branch) => {
    setEditingBranch(branch.id);
    setBranchForm({ name: branch.name, lat: branch.lat, lng: branch.lng, radius: branch.radius });
  };

  const handleSaveBranch = (e) => {
    e.preventDefault();
    setBranches(branches.map(b => b.id === editingBranch ? { 
      ...b, 
      name: branchForm.name, 
      lat: parseFloat(branchForm.lat), 
      lng: parseFloat(branchForm.lng), 
      radius: parseInt(branchForm.radius) 
    } : b));
    setEditingBranch(null);
    showSystemAlert("Sukses", "Data Geofence Cabang berhasil diperbarui.");
  };

  const handleAddBranch = (e) => {
    e.preventDefault();
    const newBranch = {
      id: Date.now(),
      name: branchForm.name,
      lat: parseFloat(branchForm.lat),
      lng: parseFloat(branchForm.lng),
      radius: parseInt(branchForm.radius)
    };
    setBranches([...branches, newBranch]);
    setShowAddBranch(false);
    setBranchForm({ name: '', lat: '', lng: '', radius: '' });
    showSystemAlert("Sukses", "Cabang baru berhasil didaftarkan.");
  };

  const handleDeleteBranch = (id) => {
    showSystemConfirm(
      "Hapus Cabang", 
      "Apakah Anda yakin ingin menghapus cabang ini? Karyawan yang bertugas di cabang ini tidak akan bisa login atau absen sebelum ditugaskan ulang.",
      () => {
        setBranches(branches.filter(b => b.id !== id));
      }
    );
  };

  // SINKRONISASI MANAJEMEN TIM (CRUD KARYAWAN)
  const openEditUser = (usr) => {
    setEditingUser(usr.id);
    setUserForm({ name: usr.name, pin: usr.pin, branchId: usr.branchId || '' });
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    setUsers(users.map(u => u.id === editingUser ? {
      ...u,
      name: userForm.name,
      pin: userForm.pin,
      branchId: userForm.branchId ? parseInt(userForm.branchId) : null
    } : u));
    setEditingUser(null);
    showSystemAlert("Sukses", "Profil karyawan berhasil diperbarui.");
  };

  const handleAddUser = (e) => {
    e.preventDefault();
    const newUser = {
      id: Date.now(),
      name: userForm.name,
      pin: userForm.pin,
      role: 'karyawan',
      branchId: userForm.branchId ? parseInt(userForm.branchId) : null
    };
    setUsers([...users, newUser]);
    setShowAddUser(false);
    setUserForm({ name: '', pin: '', branchId: '' });
    showSystemAlert("Sukses", "Karyawan baru berhasil ditambahkan.");
  };

  const handleDeleteUser = (id) => {
    showSystemConfirm(
      "Hapus Karyawan",
      "Apakah Anda yakin ingin menghapus data karyawan ini dari database sistem secara permanen?",
      () => {
        setUsers(users.filter(u => u.id !== id));
      }
    );
  };

  // HANDLER EDIT PIN ADMIN
  const handleUpdateAdminPin = (e) => {
    e.preventDefault();
    if (newAdminPin.length !== 4 || isNaN(newAdminPin)) {
      setAdminPinError("PIN Keamanan harus tepat 4 digit angka!");
      return;
    }
    setUsers(prev => prev.map(u => u.role === 'admin' ? { ...u, pin: newAdminPin } : u));
    setUser(prev => prev ? { ...prev, pin: newAdminPin } : null);
    setShowAdminPinModal(false);
    setNewAdminPin('');
    setAdminPinError('');
    showSystemAlert("PIN Diperbarui", "PIN Keamanan Super Admin telah sukses diganti.");
  };

  // BARU: HANDLER MODAL UBAH LOG ABSENSI KARYAWAN (PRODUKSI)
  const openEditAttendance = (log) => {
    setEditingAttendance(log.id);
    setAttendanceForm({
      userName: log.userName,
      branchName: log.branchName,
      type: log.type,
      time: log.time,
      date: log.date,
      distance: log.distance,
      status: log.status
    });
  };

  const handleSaveAttendance = (e) => {
    e.preventDefault();
    // Otomatis ubah metadata monthYear jika string tanggalnya diedit
    let computedMonthYear = selectedMonthYear;
    if (attendanceForm.date.toLowerCase().includes('mei')) computedMonthYear = '2026-05';
    if (attendanceForm.date.toLowerCase().includes('jun')) computedMonthYear = '2026-06';
    if (attendanceForm.date.toLowerCase().includes('jul')) computedMonthYear = '2026-07';

    setAttendances(attendances.map(a => a.id === editingAttendance ? {
      ...a,
      type: attendanceForm.type,
      time: attendanceForm.time,
      date: attendanceForm.date,
      distance: parseInt(attendanceForm.distance),
      status: attendanceForm.status,
      monthYear: computedMonthYear
    } : a));

    setEditingAttendance(null);
    showSystemAlert("Data Dikoreksi", "Catatan aktivitas kehadiran karyawan telah disesuaikan manual.");
  };

  const handleDeleteAttendance = (id) => {
    showSystemConfirm(
      "Hapus Log Kehadiran",
      "Apakah Anda yakin ingin menghapus catatan kehadiran ini secara permanen dari arsip?",
      () => {
        setAttendances(attendances.filter(a => a.id !== id));
      }
    );
  };

  // METRIK FORMULA: JUMLAH MASUK KERJA SEBULAN (DENGAN FILTER BULAN DINAMIS)
  const getMonthlyCheckInCount = (empName, targetMonthYear) => {
    return attendances.filter(a => {
      const isEmployee = a.userName.toLowerCase().trim() === empName.toLowerCase().trim();
      const isMasuk = a.type === 'Masuk';
      const isThisMonth = a.monthYear === targetMonthYear;
      return isEmployee && isMasuk && isThisMonth;
    }).length;
  };

  // METRIK FORMULA: JUMLAH PULANG KERJA SEBULAN (DENGAN FILTER BULAN DINAMIS)
  const getMonthlyCheckOutCount = (empName, targetMonthYear) => {
    return attendances.filter(a => {
      const isEmployee = a.userName.toLowerCase().trim() === empName.toLowerCase().trim();
      const isPulang = a.type === 'Pulang';
      const isThisMonth = a.monthYear === targetMonthYear;
      return isEmployee && isPulang && isThisMonth;
    }).length;
  };

  // BARU & DISEMPURNAKAN: EKSPOR LAPORAN EXCEL (.CSV) KHUSUS BULAN YANG SEDANG TERFILTER
  const exportToCSV = () => {
    // 1. Ambil data yang saat ini sedang aktif difilter oleh selektor bulan & cabang di UI
    const targetData = attendances.filter(log => {
      const matchesMonth = log.monthYear === selectedMonthYear;
      const matchesBranch = selectedBranchFilter === '' || log.branchName === selectedBranchFilter;
      const matchesSearch = log.userName.toLowerCase().includes(attendanceSearch.toLowerCase());
      return matchesMonth && matchesBranch && matchesSearch;
    });

    // 2. Format CSV Header & Konten
    let csvContent = "\uFEFF"; 
    csvContent += "REKAP LAPORAN ABSENSI LAUNDRY PRO 88\n";
    csvContent += `Periode Laporan: ${monthYearLabel(selectedMonthYear)}\n`;
    csvContent += `Cabang: ${selectedBranchFilter || 'Semua Cabang'}\n\n`;
    csvContent += "ID Transaksi;Nama Karyawan;Cabang Penugasan;Tipe Absen;Waktu Jam;Tanggal;Jarak GPS (Meter);Status Ketepatan\n";
    
    targetData.forEach(log => {
      csvContent += `${log.id};"${log.userName}";"${log.branchName}";"${log.type}";"${log.time}";"${log.date}";${log.distance};"${log.status}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekap_Absensi_${selectedMonthYear}_${selectedBranchFilter || 'Semua_Cabang'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // FILTERED LOGS UNTUK TAB LOG ABSENSI
  const filteredAttendances = attendances.filter(log => {
    const matchesSearch = log.userName.toLowerCase().includes(attendanceSearch.toLowerCase());
    const matchesBranch = selectedBranchFilter === '' || log.branchName === selectedBranchFilter;
    const matchesMonth = log.monthYear === selectedMonthYear;
    return matchesSearch && matchesBranch && matchesMonth;
  });

  // STATISTIK HITUNGAN UNTUK DASHBOARD RINGKASAN (TERINTEGRASI BULAN TERPILIH)
  const currentMonthAttendances = attendances.filter(a => a.monthYear === selectedMonthYear);
  const statsTotalAbsen = currentMonthAttendances.length;
  const statsTepatWaktu = currentMonthAttendances.filter(a => a.status === 'Tepat Waktu').length;
  const statsTerlambat = currentMonthAttendances.filter(a => a.status === 'Terlambat').length;
  const onTimePercent = statsTotalAbsen ? Math.round((statsTepatWaktu / statsTotalAbsen) * 100) : 0;

  const NavButton = ({ id, icon: Icon, label }) => (
    <button 
      onClick={() => { setActiveTab(id); setMobileMenuOpen(false); }} 
      className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-wider ${activeTab === id ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
    >
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-950 flex font-sans text-slate-200">
      
      {/* Mobile Top Header Admin Bar */}
      <div className="lg:hidden fixed top-0 left-0 w-full bg-slate-900 border-b border-slate-800 text-white p-4 flex justify-between items-center z-40 shadow-md">
        <div className="flex items-center gap-2 font-black text-sm tracking-widest text-indigo-400">
          <ShieldCheck size={20} className="text-indigo-500"/> PORTAL ADMIN V3
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 bg-slate-800 rounded-lg text-slate-300">
          {mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className={`fixed lg:static top-0 left-0 h-full w-64 bg-slate-900 border-r border-slate-900 shadow-xl z-30 transform transition-transform duration-300 lg:translate-x-0 flex flex-col justify-between ${mobileMenuOpen ? 'translate-x-0 pt-20 lg:pt-0' : '-translate-x-full'}`}>
        <div>
          <div className="p-6 border-b border-slate-950 hidden lg:block">
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                <ShieldCheck size={18} className="text-white" />
              </div>
              <div>
                <h2 className="text-xs font-black tracking-widest text-white uppercase">Laundry Pro 88</h2>
                <span className="text-[10px] text-slate-500 font-bold">Portal Kendali Geofence</span>
              </div>
            </div>
          </div>
          
          <nav className="p-4 space-y-1.5">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-2">Menu Navigasi</p>
            <NavButton id="ringkasan" icon={Award} label="Dashboard" />
            <NavButton id="rekap" icon={FileText} label="Log Absensi" />
            <NavButton id="karyawan" icon={Users} label="Manajemen Tim" />
            <NavButton id="cabang" icon={Map} label="Geofence Cabang" />
          </nav>
        </div>
        
        <div className="p-4 border-t border-slate-950 space-y-2">
          {/* Tombol Baru untuk Merubah PIN ADMIN */}
          <button 
            onClick={() => {
              setNewAdminPin('');
              setAdminPinError('');
              setShowAdminPinModal(true);
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-slate-300 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-xl transition-all font-bold text-xs uppercase tracking-widest"
          >
            <Key size={13} className="text-indigo-400" /> Ubah PIN Admin
          </button>

          <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl transition-colors font-bold text-xs uppercase tracking-widest">
            <LogOut size={14} /> Keluar Aplikasi
          </button>
        </div>
      </div>

      {/* Overlay Sidebar Mobile */}
      {mobileMenuOpen && <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={() => setMobileMenuOpen(false)}></div>}

      {/* Main Panel Area */}
      <div className="flex-1 overflow-auto w-full pt-20 lg:pt-0">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4 border-b border-slate-900 pb-5">
            <div>
              <h1 className="text-xl md:text-2xl font-black text-white tracking-tight">
                {activeTab === 'ringkasan' ? 'Ringkasan Portal' : activeTab === 'rekap' ? 'Log Aktivitas Karyawan' : activeTab === 'karyawan' ? 'Daftar Karyawan Laundry' : 'Koordinat Cabang Laundry'}
              </h1>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-0.5">Laundry Pro 88 Control Center • Version 3.2</p>
            </div>
            
            {/* INPUT SELEKTOR BULAN UTAMA (Mendukung Operasional Hingga Bertahun-tahun) */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest shrink-0">Arsip Bulan:</span>
              <select
                value={selectedMonthYear}
                onChange={(e) => setSelectedMonthYear(e.target.value)}
                className="bg-slate-900 border border-slate-800 text-xs font-bold text-indigo-400 px-3 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {getAvailableMonths().map(my => (
                  <option key={my} value={my}>{monthYearLabel(my)}</option>
                ))}
              </select>
            </div>
          </div>

          {/* TAB 1: DASHBOARD RINGKASAN */}
          {activeTab === 'ringkasan' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              {/* Stat Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-900">
                  <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Karyawan Terdaftar</p>
                  <p className="text-2xl font-black text-white mt-1">{users.filter(u => u.role !== 'admin').length} Orang</p>
                </div>
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-900">
                  <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Cabang Geofence</p>
                  <p className="text-2xl font-black text-blue-400 mt-1">{branches.length} Cabang</p>
                </div>
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-900">
                  <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Total Absen Masuk ({monthYearLabel(selectedMonthYear)})</p>
                  <p className="text-2xl font-black text-emerald-400 mt-1">{currentMonthAttendances.filter(a => a.type === 'Masuk').length} Transaksi</p>
                </div>
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-900">
                  <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Ketepatan Waktu ({monthYearLabel(selectedMonthYear)})</p>
                  <p className="text-2xl font-black text-indigo-400 mt-1">{onTimePercent}%</p>
                </div>
              </div>

              {/* TABEL REKAP KEHADIRAN BULANAN KARYAWAN (Detail Masuk dalam Sebulan) */}
              <div className="bg-slate-900 rounded-2xl border border-slate-900 p-5 md:p-6 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                  <div>
                    <h3 className="text-sm font-black tracking-widest text-slate-400 uppercase flex items-center gap-2">
                      <Clock size={16} className="text-indigo-400" /> Rekap Kehadiran Bulanan ({monthYearLabel(selectedMonthYear)})
                    </h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">Akumulasi sebulan masuk & pulang kerja per-karyawan</p>
                  </div>
                  <span className="text-[10px] self-start bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                    Periode Aktif
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-950">
                    <thead>
                      <tr className="text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        <th className="pb-3 pt-2">Nama Karyawan</th>
                        <th className="pb-3 pt-2">Cabang Penempatan</th>
                        <th className="pb-3 pt-2 text-center">Total Masuk (Bulan Ini)</th>
                        <th className="pb-3 pt-2 text-center">Total Pulang (Bulan Ini)</th>
                        <th className="pb-3 pt-2">Persentase Keaktifan (Target 26 Hari)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-950 text-slate-300">
                      {users.filter(u => u.role !== 'admin').map(emp => {
                        const checkInCount = getMonthlyCheckInCount(emp.name, selectedMonthYear);
                        const checkOutCount = getMonthlyCheckOutCount(emp.name, selectedMonthYear);
                        const targetDays = 26;
                        const activePercent = Math.min(100, Math.round((checkInCount / targetDays) * 100));
                        const empBranch = branches.find(b => b.id === emp.branchId)?.name || 'Belum Ditugaskan';

                        return (
                          <tr key={emp.id} className="hover:bg-slate-950/20 transition text-xs">
                            <td className="py-4 font-black text-white flex items-center gap-2">
                              <div className="w-7 h-7 bg-slate-950 rounded-xl flex items-center justify-center text-[11px] text-indigo-400 font-bold border border-slate-800">
                                {emp.name.charAt(0)}
                              </div>
                              {emp.name}
                            </td>
                            <td className="py-4 text-slate-400 font-semibold">{empBranch}</td>
                            <td className="py-4 text-center">
                              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-xl font-black text-xs inline-block">
                                {checkInCount} Kali
                              </span>
                            </td>
                            <td className="py-4 text-center">
                              <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 px-3 py-1 rounded-xl font-black text-xs inline-block">
                                {checkOutCount} Kali
                              </span>
                            </td>
                            <td className="py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-24 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-850">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      activePercent >= 80 ? 'bg-emerald-500' : activePercent >= 50 ? 'bg-indigo-500' : 'bg-rose-500'
                                    }`} 
                                    style={{ width: `${activePercent}%` }}
                                  ></div>
                                </div>
                                <span className="font-mono font-bold text-slate-200 text-[11px]">{activePercent}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Data visual dan Grafik Ringkasan */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900 rounded-2xl border border-slate-900 p-5 flex flex-col items-center justify-center md:col-span-1">
                  <h3 className="text-xs font-black tracking-widest text-slate-400 uppercase mb-4 text-center">Analisis Ketepatan Waktu ({monthYearLabel(selectedMonthYear)})</h3>
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-95" viewBox="0 0 36 36">
                      <path
                        className="text-slate-850"
                        strokeWidth="4"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-emerald-500"
                        strokeWidth="4"
                        strokeDasharray={`${onTimePercent}, 100`}
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-2xl font-black text-white">{onTimePercent}%</span>
                      <span className="text-[8px] text-slate-400 uppercase tracking-widest font-semibold">Tepat Waktu</span>
                    </div>
                  </div>
                  
                  <div className="w-full flex justify-around mt-4 pt-4 border-t border-slate-950 text-[11px] font-semibold text-slate-400">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block"></span> {statsTepatWaktu} Tepat</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-rose-500 rounded-full inline-block"></span> {statsTerlambat} Telat</span>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-2xl border border-slate-900 p-5 md:col-span-2">
                  <h3 className="text-xs font-black tracking-widest text-slate-400 uppercase mb-4">Aktivitas Terkini ({monthYearLabel(selectedMonthYear)})</h3>
                  <div className="space-y-3">
                    {currentMonthAttendances.slice(0, 3).map(log => (
                      <div key={log.id} className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-900">
                        <div className="flex items-center gap-3">
                          <img src={log.photo} alt="Bukti" className="w-8 h-8 rounded-lg object-cover border border-slate-800" />
                          <div>
                            <p className="text-xs font-bold text-white">{log.userName}</p>
                            <p className="text-[10px] text-slate-500">{log.branchName}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`inline-block px-2 py-0.5 text-[9px] font-black rounded uppercase ${log.type === 'Masuk' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>{log.type}</span>
                          <p className="text-[10px] text-slate-400 font-mono font-bold mt-1">{log.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LOG ABSENSI (MENDUKUNG FILTER BULAN DAN EKSPOR EXCEL) */}
          {activeTab === 'rekap' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                  <input 
                    type="text" 
                    placeholder="Cari nama karyawan..."
                    value={attendanceSearch}
                    onChange={(e) => setAttendanceSearch(e.target.value)}
                    className="bg-slate-900 border border-slate-900 text-white rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder:text-slate-600"
                  />
                  <select
                    value={selectedBranchFilter}
                    onChange={(e) => setSelectedBranchFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-900 text-white rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Semua Cabang</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
                
                {/* TOMBOL UNDUH LAPORAN EXCEL UNTUK PERIODE BULAN TERPILIH */}
                <button
                  onClick={exportToCSV}
                  className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-widest px-5 py-3 rounded-xl shadow-lg transition duration-200"
                >
                  <Download size={14}/> Ekspor Bulanan ke Excel
                </button>
              </div>

              <div className="bg-slate-900 rounded-2xl border border-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-950">
                    <thead className="bg-slate-950">
                      <tr>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-wider">Bukti Foto</th>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-wider">Karyawan & Cabang</th>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-wider">Waktu & Tanggal</th>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-wider">Detail GPS</th>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-center text-[10px] font-black text-slate-500 uppercase tracking-wider">Aksi Admin</th>
                      </tr>
                    </thead>
                    <tbody className="bg-slate-900 divide-y divide-slate-950 text-slate-300">
                      {filteredAttendances.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="px-6 py-12 text-center text-xs text-slate-500 font-bold">
                            Belum ada aktivitas absensi pada periode bulan ini ({monthYearLabel(selectedMonthYear)}).
                          </td>
                        </tr>
                      ) : (
                        filteredAttendances.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-950/20 transition">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="w-12 h-12 bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
                                <img src={log.photo} alt="bukti" className="w-full h-full object-cover" />
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <p className="text-xs font-black text-white">{log.userName}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5">{log.branchName}</p>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-1.5 py-0.5 text-[8px] font-black rounded uppercase ${log.type === 'Masuk' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>{log.type}</span>
                                <span className="text-xs font-bold text-slate-200">{log.time}</span>
                              </div>
                              <p className="text-[9px] text-slate-500 mt-1">{log.date}</p>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <p className="text-xs font-bold text-slate-300">Presisi: {log.distance}m</p>
                              <p className="text-[10px] text-slate-500 mt-0.5">Sistem Autentikasi Wajah</p>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-block px-2.5 py-1 text-[9px] font-black rounded-full ${log.status === 'Tepat Waktu' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                                {log.status}
                              </span>
                            </td>
                            {/* TOMBOL EDIT DATA KEHADIRAN MANUALLY */}
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <div className="flex justify-center items-center gap-1.5">
                                <button 
                                  onClick={() => openEditAttendance(log)}
                                  className="p-1.5 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white rounded-lg transition"
                                  title="Ubah aktivitas absen"
                                >
                                  <Edit3 size={12}/>
                                </button>
                                <button 
                                  onClick={() => handleDeleteAttendance(log.id)}
                                  className="p-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 rounded-lg transition"
                                  title="Hapus"
                                >
                                  <Trash2 size={12}/>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MANAJEMEN TIM */}
          {activeTab === 'karyawan' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex justify-end">
                <button 
                  onClick={() => {
                    setUserForm({ name: '', pin: '', branchId: '' });
                    setShowAddUser(true);
                  }}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/15"
                >
                  <Plus size={14}/> Tambah Karyawan
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {users.filter(u => u.role !== 'admin').map(u => {
                  const userBranch = branches.find(b => b.id === u.branchId);
                  const checkInMonthCount = getMonthlyCheckInCount(u.name, selectedMonthYear);

                  return (
                    <div key={u.id} className="bg-slate-900 border border-slate-900 rounded-2xl p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div className="w-10 h-10 bg-slate-950 rounded-xl flex items-center justify-center text-blue-400 border border-slate-800">
                            <User size={18} />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button 
                              onClick={() => openEditUser(u)}
                              className="p-1.5 bg-slate-950 border border-slate-855 text-slate-400 hover:text-white rounded-lg transition"
                            >
                              <Edit3 size={12}/>
                            </button>
                            <button 
                              onClick={() => handleDeleteUser(u.id)}
                              className="p-1.5 bg-rose-500/10 border border-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-lg transition"
                            >
                              <Trash2 size={12}/>
                            </button>
                          </div>
                        </div>

                        <h3 className="text-sm font-black text-white">{u.name}</h3>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">{userBranch ? userBranch.name : 'Belum Ditugaskan'}</p>
                        
                        {/* Tampilkan counter ringkas per-karyawan */}
                        <div className="mt-3 inline-flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border border-indigo-500/10">
                          <Clock size={10} /> Hadir Bulan Ini: {checkInMonthCount} Kali
                        </div>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-slate-950 flex justify-between items-center text-xs">
                        <span className="text-[10px] text-slate-500 font-bold">KODE PIN: <strong className="font-mono text-slate-200 tracking-wider bg-slate-950 px-1.5 py-0.5 rounded ml-1">{u.pin}</strong></span>
                        <span className="text-[10px] font-black text-emerald-400 uppercase bg-emerald-500/10 px-2 py-0.5 rounded">Aktif</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: GEOFENCE CABANG */}
          {activeTab === 'cabang' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex justify-end">
                <button 
                  onClick={() => {
                    setBranchForm({ name: '', lat: '', lng: '', radius: '' });
                    setShowAddBranch(true);
                  }}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/15"
                >
                  <Plus size={14}/> Tambah Cabang Baru
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {branches.map(b => (
                  <div key={b.id} className="bg-slate-900 border border-slate-900 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 bg-slate-950 rounded-xl flex items-center justify-center text-indigo-400 border border-slate-800">
                          <Store size={18} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={() => openEditBranch(b)}
                            className="p-1.5 bg-slate-950 border border-slate-850 text-slate-400 hover:text-white rounded-lg transition"
                          >
                            <Edit3 size={12}/>
                          </button>
                          <button 
                            onClick={() => handleDeleteBranch(b.id)}
                            className="p-1.5 bg-rose-500/10 border border-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-lg transition"
                          >
                            <Trash2 size={12}/>
                          </button>
                        </div>
                      </div>

                      <h3 className="text-sm font-black text-white">{b.name}</h3>
                      <p className="text-[10px] text-slate-500 font-mono mt-1.5 leading-relaxed">Lat: {b.lat}<br/>Lng: {b.lng}</p>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-slate-950 flex justify-between items-center text-xs">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Radius Batas</span>
                      <span className="text-xs font-black text-blue-400">{b.radius} meter</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* --- MODAL UBAH PIN ADMIN --- */}
      {showAdminPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setShowAdminPinModal(false)}></div>
          <div className="relative bg-slate-900 border border-slate-855 rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-850 bg-slate-950 flex justify-between items-center">
              <h3 className="text-sm font-black tracking-widest text-white uppercase flex items-center gap-2">
                <Key size={16} className="text-indigo-400" /> Ubah PIN Keamanan Admin
              </h3>
              <button onClick={() => setShowAdminPinModal(false)} className="text-slate-400 hover:text-white"><X size={16}/></button>
            </div>
            
            <form onSubmit={handleUpdateAdminPin} className="p-6 space-y-4">
              <div>
                <p className="text-[11px] text-slate-400 font-semibold mb-4 bg-indigo-500/5 p-3 rounded-xl border border-indigo-500/10 leading-relaxed">
                  PIN Baru ini akan digunakan untuk proses autentikasi login Anda berikutnya sebagai Super Admin. Harap catat PIN baru Anda dengan baik.
                </p>
                
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">PIN Baru (Tepat 4 Angka)</label>
                  <button 
                    type="button" 
                    onClick={() => setShowAdminPinVisible(!showAdminPinVisible)}
                    className="text-xs text-indigo-400 font-bold hover:text-indigo-300"
                  >
                    {showAdminPinVisible ? "Sembunyikan" : "Tampilkan"}
                  </button>
                </div>

                <input 
                  type={showAdminPinVisible ? "text" : "password"}
                  maxLength="4"
                  pattern="[0-9]*"
                  inputMode="numeric"
                  value={newAdminPin}
                  onChange={e => setNewAdminPin(e.target.value.replace(/\D/g, ''))} 
                  placeholder="••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3.5 text-2xl font-mono tracking-[0.5em] font-black text-white outline-none focus:ring-1 focus:ring-indigo-500 text-center" 
                  required
                />
              </div>

              {adminPinError && (
                <p className="text-rose-400 text-[11px] font-bold text-center mt-1">{adminPinError}</p>
              )}

              <div className="pt-4 border-t border-slate-950 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAdminPinModal(false)} className="px-4 py-2.5 text-xs font-bold text-slate-400 bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-900">Batal</button>
                <button type="submit" className="px-5 py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/10">Perbarui PIN</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- BARU: MODAL UBAH AKTIVITAS ABSENSI KARYAWAN (EDIT LOG) --- */}
      {editingAttendance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setEditingAttendance(null)}></div>
          <div className="relative bg-slate-900 border border-slate-850 rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-855 bg-slate-950 flex justify-between items-center">
              <h3 className="text-sm font-black tracking-widest text-white uppercase flex items-center gap-2">
                <Settings size={16} className="text-blue-500" /> Koreksi Data Absensi Karyawan
              </h3>
              <button onClick={() => setEditingAttendance(null)} className="text-slate-400 hover:text-white"><X size={16}/></button>
            </div>
            
            <form onSubmit={handleSaveAttendance} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Karyawan</label>
                <input 
                  type="text" 
                  value={attendanceForm.userName} 
                  disabled
                  className="w-full bg-slate-950 border border-slate-855 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-400 cursor-not-allowed outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Tipe Absen</label>
                  <select 
                    value={attendanceForm.type}
                    onChange={e => setAttendanceForm({...attendanceForm, type: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Masuk">Masuk</option>
                    <option value="Pulang">Pulang</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Status Ketepatan</label>
                  <select 
                    value={attendanceForm.status}
                    onChange={e => setAttendanceForm({...attendanceForm, status: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Tepat Waktu">Tepat Waktu</option>
                    <option value="Terlambat">Terlambat</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Waktu Jam (HH:MM)</label>
                  <input 
                    type="text" 
                    value={attendanceForm.time}
                    onChange={e => setAttendanceForm({...attendanceForm, time: e.target.value})}
                    placeholder="08:00"
                    className="w-full bg-slate-950 border border-slate-800 text-center rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-white outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Tanggal Input</label>
                  <input 
                    type="text" 
                    value={attendanceForm.date}
                    onChange={e => setAttendanceForm({...attendanceForm, date: e.target.value})}
                    placeholder="22 Jun 2026"
                    className="w-full bg-slate-950 border border-slate-800 text-center rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Simulasi Jarak GPS ke Cabang (Meter)</label>
                <input 
                  type="number" 
                  value={attendanceForm.distance}
                  onChange={e => setAttendanceForm({...attendanceForm, distance: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-950 flex justify-end gap-3">
                <button type="button" onClick={() => setEditingAttendance(null)} className="px-4 py-2.5 text-xs font-bold text-slate-400 bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-900">Batal</button>
                <button type="submit" className="px-5 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/10">Koreksi Data</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL ADD / EDIT USER KARYAWAN --- */}
      {(showAddUser || editingUser) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm animate-fade-in" onClick={() => { setShowAddUser(false); setEditingUser(null); }}></div>
          <div className="relative bg-slate-900 border border-slate-850 rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-850 bg-slate-950 flex justify-between items-center">
              <h3 className="text-sm font-black tracking-widest text-white uppercase flex items-center gap-2">
                <User size={16} className="text-blue-500" /> {editingUser ? 'Edit Karyawan' : 'Tambah Karyawan Baru'}
              </h3>
              <button onClick={() => { setShowAddUser(false); setEditingUser(null); }} className="text-slate-400 hover:text-white"><X size={16}/></button>
            </div>
            
            <form onSubmit={editingUser ? handleSaveUser : handleAddUser} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap Karyawan</label>
                <input 
                  type="text" 
                  value={userForm.name} 
                  onChange={e => setUserForm({...userForm, name: e.target.value})} 
                  placeholder="Misal: Dian Sastro"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" 
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">PIN Rahasia (4-Digit)</label>
                  <input 
                    type="text" 
                    maxLength="4"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    placeholder="1234"
                    value={userForm.pin} 
                    onChange={e => setUserForm({...userForm, pin: e.target.value})} 
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-mono font-bold text-white outline-none focus:ring-1 focus:ring-blue-500 text-center" 
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Cabang Penempatan</label>
                  <select 
                    value={userForm.branchId} 
                    onChange={e => setUserForm({...userForm, branchId: e.target.value})} 
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  >
                    <option value="">Pilih Cabang</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-950 flex justify-end gap-3">
                <button type="button" onClick={() => { setShowAddUser(false); setEditingUser(null); }} className="px-4 py-2.5 text-xs font-bold text-slate-400 bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-900">Batal</button>
                <button type="submit" className="px-5 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/10">{editingUser ? 'Simpan' : 'Tambahkan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL ADD / EDIT GEOFENCE CABANG --- */}
      {(showAddBranch || editingBranch) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => { setShowAddBranch(false); setEditingBranch(null); }}></div>
          <div className="relative bg-slate-900 border border-slate-850 rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-850 bg-slate-950 flex justify-between items-center">
              <h3 className="text-sm font-black tracking-widest text-white uppercase flex items-center gap-2">
                <Store size={16} className="text-blue-500" /> {editingBranch ? 'Edit Cabang Geofence' : 'Tambah Cabang Baru'}
              </h3>
              <button onClick={() => { setShowAddBranch(false); setEditingBranch(null); }} className="text-slate-400 hover:text-white"><X size={16}/></button>
            </div>
            
            <form onSubmit={editingBranch ? handleSaveBranch : handleAddBranch} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Nama Cabang Laundry</label>
                <input 
                  type="text" 
                  value={branchForm.name} 
                  onChange={e => setBranchForm({...branchForm, name: e.target.value})} 
                  placeholder="Misal: Laundry Pro 88 Bekasi"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" 
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Latitude GPS</label>
                  <input 
                    type="number" 
                    step="any"
                    placeholder="-6.230000"
                    value={branchForm.lat} 
                    onChange={e => setBranchForm({...branchForm, lat: e.target.value})} 
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-mono font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" 
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Longitude GPS</label>
                  <input 
                    type="number" 
                    step="any"
                    placeholder="106.970000"
                    value={branchForm.lng} 
                    onChange={e => setBranchForm({...branchForm, lng: e.target.value})} 
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-mono font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" 
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Radius Toleransi Geofence (Meter)</label>
                <input 
                  type="number" 
                  placeholder="Misal: 50"
                  value={branchForm.radius} 
                  onChange={e => setBranchForm({...branchForm, radius: e.target.value})} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" 
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-950 flex justify-end gap-3">
                <button type="button" onClick={() => { setShowAddBranch(false); setEditingBranch(null); }} className="px-4 py-2.5 text-xs font-bold text-slate-400 bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-900">Batal</button>
                <button type="submit" className="px-5 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/10">{editingBranch ? 'Simpan' : 'Tambahkan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* CSS Animasi dan Styling Tambahan */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        .animate-scan {
          animation: scan 2.2s ease-in-out infinite alternate;
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.2s ease-in-out double;
        }
        .bg-radial-grid {
          background-size: 20px 20px;
          background-image: radial-gradient(circle, rgba(255,255,255,0.05) 1px, transparent 1px);
        }
      `}} />
    </div>
  );
}