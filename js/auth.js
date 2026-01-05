import { 
  auth, 
  db, 
  signInWithEmailAndPassword,
  collection,
  query,
  where,
  getDocs 
} from './firebase-config.js';

document.addEventListener('DOMContentLoaded', function() {
  const loginForm = document.getElementById('loginForm');
  const messageDiv = document.getElementById('message');
  
  if (!loginForm) return;
  
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
      // تسجيل الدخول
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // جلب بيانات المستخدم من Firestore
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        querySnapshot.forEach((docSnap) => {
          const userData = docSnap.data();
          
          // توجيه حسب الدور
          if (userData.role === 'admin') {
            localStorage.setItem('user', JSON.stringify({...userData, id: docSnap.id}));
            localStorage.setItem('userId', docSnap.id);
            window.location.href = 'admin-dashboard.html';
          } else if (userData.role === 'student') {
            localStorage.setItem('user', JSON.stringify({...userData, id: docSnap.id}));
            localStorage.setItem('userId', docSnap.id);
            window.location.href = 'student-courses.html';
          } else {
            showMessage('دور المستخدم غير معروف', 'error');
          }
        });
      } else {
        showMessage('المستخدم غير موجود', 'error');
      }
      
    } catch (error) {
      console.error('خطأ في تسجيل الدخول:', error);
      let errorMessage = 'خطأ في تسجيل الدخول';
      
      switch(error.code) {
        case 'auth/user-not-found':
          errorMessage = 'المستخدم غير موجود';
          break;
        case 'auth/wrong-password':
          errorMessage = 'كلمة المرور خاطئة';
          break;
        case 'auth/invalid-email':
          errorMessage = 'البريد الإلكتروني غير صالح';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'تم إجراء محاولات كثيرة، حاول لاحقاً';
          break;
      }
      
      showMessage(errorMessage, 'error');
    }
  });
  
  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    setTimeout(() => {
      messageDiv.textContent = '';
      messageDiv.className = 'message';
    }, 5000);
  }
});