import { 
  db, 
  auth,
  collection,
  getDocs,
  query,
  where 
} from './firebase-config.js';

document.addEventListener('DOMContentLoaded', async () => {
  // التحقق من تسجيل الدخول
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || user.role !== 'student') {
    window.location.href = 'index.html';
    return;
  }
  
  // عرض اسم الطالب
  document.getElementById('studentNameText').textContent = user.name || user.email;
  
  // تحميل كورسات الطالب
  await loadStudentCourses(user.email);
  
  // إعداد النوافذ المنبثقة
  setupModalListeners();
  
  // تسجيل الخروج
  document.getElementById('logoutBtn').addEventListener('click', () => {
    auth.signOut();
    localStorage.clear();
    window.location.href = 'index.html';
  });
});

// تحميل كورسات الطالب
async function loadStudentCourses(studentEmail) {
  try {
    // 1. جلب بيانات الطالب
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', studentEmail));
    const userSnapshot = await getDocs(userQuery);
    
    if (userSnapshot.empty) {
      showNoCourses();
      return;
    }
    
    let enrolledCourses = [];
    userSnapshot.forEach(doc => {
      const userData = doc.data();
      enrolledCourses = userData.enrolledCourses || [];
    });
    
    // 2. جلب تفاصيل الكورسات
    const coursesRef = collection(db, 'courses');
    const coursesSnapshot = await getDocs(coursesRef);
    
    const coursesContainer = document.getElementById('coursesContainer');
    const noCoursesMessage = document.getElementById('noCoursesMessage');
    
    if (enrolledCourses.length === 0) {
      showNoCourses();
      return;
    }
    
    coursesContainer.innerHTML = '';
    let foundCourses = false;
    
    coursesSnapshot.forEach(doc => {
      const course = doc.data();
      if (enrolledCourses.includes(doc.id)) {
        foundCourses = true;
        const courseCard = `
          <div class="course-card">
            <div class="badge student" style="margin-bottom: 10px;">
              <i class="fas fa-graduation-cap"></i> مسجل
            </div>
            <h3>${course.title}</h3>
            <p style="color: var(--text-secondary); margin: 10px 0;">${course.description}</p>
            <div style="font-size: 12px; color: var(--card-border); margin: 10px 0;">
              <i class="fas fa-user-tie"></i> المدرس: ${course.createdBy}
            </div>
            <button class="btn" onclick="viewCourseVideos('${doc.id}', '${course.title}')">
              <i class="fas fa-play-circle"></i> عرض المحاضرات
            </button>
          </div>
        `;
        coursesContainer.innerHTML += courseCard;
      }
    });
    
    if (!foundCourses) {
      showNoCourses();
    } else {
      noCoursesMessage.style.display = 'none';
      coursesContainer.style.display = 'grid';
    }
    
  } catch (error) {
    console.error('خطأ في تحميل الكورسات:', error);
    showNoCourses();
  }
}

function showNoCourses() {
  document.getElementById('coursesContainer').style.display = 'none';
  document.getElementById('noCoursesMessage').style.display = 'block';
}

// عرض فيديوهات كورس معين
window.viewCourseVideos = async function(courseId, courseTitle) {
  try {
    const videosRef = collection(db, 'videos');
    const q = query(videosRef, where('courseId', '==', courseId));
    const snapshot = await getDocs(q);
    
    const modal = document.getElementById('videosModal');
    const videosList = modal.querySelector('#videosList') || document.createElement('div');
    videosList.id = 'videosList';
    
    if (snapshot.empty) {
      videosList.innerHTML = `
        <div style="text-align: center; padding: 40px;">
          <i class="fas fa-video-slash" style="font-size: 50px; color: var(--card-border); margin-bottom: 20px;"></i>
          <h3 style="color: var(--text-secondary);">لا توجد محاضرات</h3>
          <p style="color: var(--card-border);">سيتم إضافة المحاضرات قريباً</p>
        </div>
      `;
    } else {
      let videosHTML = '';
      snapshot.forEach(doc => {
        const video = doc.data();
        const embedUrl = video.driveUrl.replace('/view', '/preview');
        
        videosHTML += `
          <div class="video-item" style="margin-bottom: 30px;">
            <h3>${video.title}</h3>
            <p style="color: var(--text-secondary); margin: 10px 0;">${video.description}</p>
            <div class="video-frame" style="background: #000; border-radius: var(--radius); overflow: hidden;">
              <iframe 
                src="${embedUrl}" 
                width="100%" 
                height="400" 
                frameborder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowfullscreen>
              </iframe>
            </div>
            <div style="font-size: 12px; color: var(--card-border); margin-top: 10px;">
              <i class="fas fa-calendar"></i> ${new Date(video.createdAt).toLocaleDateString('ar-EG')}
            </div>
          </div>
        `;
      });
      videosList.innerHTML = videosHTML;
    }
    
    modal.querySelector('.modal-content').innerHTML = `
      <span class="close-modal">&times;</span>
      <h2><i class="fas fa-video"></i> ${courseTitle} - المحاضرات</h2>
      ${videosList.outerHTML}
    `;
    
    modal.style.display = 'flex';
  } catch (error) {
    console.error('خطأ في تحميل الفيديوهات:', error);
    alert('❌ خطأ في تحميل المحاضرات');
  }
};

// إعداد النوافذ المنبثقة
function setupModalListeners() {
  const modal = document.getElementById('videosModal');
  
  // إغلاق بالنقر على X
  modal.addEventListener('click', (e) => {
    if (e.target.classList.contains('close-modal')) {
      modal.style.display = 'none';
    }
  });
  
  // إغلاق بالنقر خارج المحتوى
  window.addEventListener('click', (event) => {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  });
}