import { 
  db, 
  auth,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  createUserWithEmailAndPassword 
} from './firebase-config.js';

// الحماية - فقط الأدمن يدخل
document.addEventListener('DOMContentLoaded', async () => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || user.role !== 'admin') {
    window.location.href = 'index.html';
    return;
  }
  
  document.getElementById('adminName').textContent = `أدمن: ${user.email}`;
  
  // تحميل البيانات
  await loadCourses();
  await populateCourseSelects();
  await populateAssignmentSelect();
  setupEventListeners();
  setupModalListeners();
  
  // تحقق من رابط الفيديو عند الإدخال
  document.getElementById('videoDriveUrl').addEventListener('input', function() {
    const url = this.value;
    if (url.includes('/view') && !url.includes('/preview')) {
      this.style.borderColor = 'var(--warning)';
      this.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.2)';
    } else if (url.includes('/preview')) {
      this.style.borderColor = 'var(--accent)';
      this.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.2)';
    } else {
      this.style.borderColor = '';
      this.style.boxShadow = '';
    }
  });
});

// تسجيل الخروج
document.getElementById('logoutBtn').addEventListener('click', () => {
  auth.signOut();
  localStorage.clear();
  window.location.href = 'index.html';
});

// تحميل الكورسات
async function loadCourses() {
  try {
    const coursesRef = collection(db, 'courses');
    const snapshot = await getDocs(coursesRef);
    
    const coursesList = document.getElementById('coursesList');
    coursesList.innerHTML = '';
    
    if (snapshot.empty) {
      coursesList.innerHTML = `
        <div class="course-card" style="text-align: center; grid-column: 1 / -1;">
          <i class="fas fa-book" style="font-size: 50px; color: var(--card-border); margin-bottom: 20px;"></i>
          <h3 style="color: var(--text-secondary);">لا توجد كورسات</h3>
          <p style="color: var(--card-border);">ابدأ بإضافة كورس جديد</p>
        </div>
      `;
      return;
    }
    
    snapshot.forEach(doc => {
      const course = doc.data();
      const courseElement = `
        <div class="course-card" data-id="${doc.id}">
          <div class="badge admin" style="margin-bottom: 10px;">
            <i class="fas fa-book"></i> كورس
          </div>
          <h3>${course.title}</h3>
          <p style="color: var(--text-secondary); margin: 10px 0;">${course.description}</p>
          <div style="font-size: 12px; color: var(--card-border); margin: 10px 0;">
            <i class="fas fa-calendar"></i> ${new Date(course.createdAt).toLocaleDateString('ar-EG')}
          </div>
          <div class="actions">
            <button class="action-btn edit" onclick="editCourse('${doc.id}')">
              <i class="fas fa-edit"></i> تعديل
            </button>
            <button class="action-btn delete" onclick="deleteCourse('${doc.id}')">
              <i class="fas fa-trash"></i> حذف
            </button>
            <button class="action-btn view" onclick="viewCourseDetails('${doc.id}')">
              <i class="fas fa-eye"></i> عرض
            </button>
          </div>
        </div>
      `;
      coursesList.innerHTML += courseElement;
    });
  } catch (error) {
    console.error('خطأ في تحميل الكورسات:', error);
  }
}

// تعبئة select dropdowns بالكورسات
async function populateCourseSelects() {
  try {
    const coursesRef = collection(db, 'courses');
    const snapshot = await getDocs(coursesRef);
    
    const selects = [
      'videoCourseSelect',
      'assignmentCourseSelect',
      'studentCoursesSelect'
    ];
    
    selects.forEach(selectId => {
      const select = document.getElementById(selectId);
      if (select) {
        select.innerHTML = '<option value="">اختر كورس...</option>';
        snapshot.forEach(doc => {
          const option = document.createElement('option');
          option.value = doc.id;
          option.textContent = doc.data().title;
          select.appendChild(option);
        });
      }
    });
  } catch (error) {
    console.error('خطأ في تعبئة الكورسات:', error);
  }
}

// تعبئة select الواجبات
async function populateAssignmentSelect() {
  try {
    const assignmentsRef = collection(db, 'assignments');
    const snapshot = await getDocs(assignmentsRef);
    
    const select = document.getElementById('submissionAssignmentSelect');
    if (select) {
      select.innerHTML = '<option value="">اختر واجب...</option>';
      snapshot.forEach(doc => {
        const option = document.createElement('option');
        option.value = doc.id;
        option.textContent = doc.data().title;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.error('خطأ في تعبئة الواجبات:', error);
  }
}

// إضافة كورس جديد
async function setupEventListeners() {
  // إضافة كورس
  document.getElementById('addCourseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('courseTitle').value;
    const description = document.getElementById('courseDescription').value;
    
    const courseData = {
      title: title,
      description: description,
      createdBy: JSON.parse(localStorage.getItem('user')).email,
      createdAt: new Date().toISOString(),
      students: []
    };
    
    try {
      await addDoc(collection(db, 'courses'), courseData);
      alert('✅ تم إضافة الكورس بنجاح');
      document.getElementById('addCourseForm').reset();
      await loadCourses();
      await populateCourseSelects();
    } catch (error) {
      console.error('خطأ في إضافة الكورس:', error);
      alert('❌ خطأ في إضافة الكورس: ' + error.message);
    }
  });
  
  // إضافة فيديو
  document.getElementById('addVideoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const courseId = document.getElementById('videoCourseSelect').value;
    const title = document.getElementById('videoTitle').value;
    const description = document.getElementById('videoDescription').value;
    let driveUrl = document.getElementById('videoDriveUrl').value;
    
    if (!courseId) {
      alert('⚠️ الرجاء اختيار كورس');
      return;
    }
    
    // 🔧 تحقق من رابط Drive
    if (!isValidDriveUrl(driveUrl)) {
      alert('⚠️ الرابط غير صالح! يجب أن يكون رابط Google Drive صحيح');
      return;
    }
    
    // 🔧 تحويل /view إلى /preview إذا لزم
    if (driveUrl.includes('/view') && !driveUrl.includes('/preview')) {
      driveUrl = driveUrl.replace('/view', '/preview');
      alert('⚠️ تم تحويل الرابط تلقائياً من /view إلى /preview');
    }
    
    const videoData = {
      courseId: courseId,
      title: title,
      description: description,
      driveUrl: driveUrl,
      createdAt: new Date().toISOString()
    };
    
    try {
      await addDoc(collection(db, 'videos'), videoData);
      alert('✅ تم إضافة المحاضرة بنجاح');
      document.getElementById('addVideoForm').reset();
    } catch (error) {
      console.error('خطأ في إضافة المحاضرة:', error);
      alert('❌ خطأ في إضافة المحاضرة: ' + error.message);
    }
  });
  
  // إضافة واجب
  document.getElementById('addAssignmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const courseId = document.getElementById('assignmentCourseSelect').value;
    const title = document.getElementById('assignmentTitle').value;
    const description = document.getElementById('assignmentDescription').value;
    const dueDate = document.getElementById('dueDate').value;
    
    if (!courseId) {
      alert('⚠️ الرجاء اختيار كورس');
      return;
    }
    
    const assignmentData = {
      courseId: courseId,
      title: title,
      description: description,
      dueDate: dueDate,
      createdAt: new Date().toISOString()
    };
    
    try {
      await addDoc(collection(db, 'assignments'), assignmentData);
      alert('✅ تم إضافة الواجب بنجاح');
      document.getElementById('addAssignmentForm').reset();
      await populateAssignmentSelect();
    } catch (error) {
      console.error('خطأ في إضافة الواجب:', error);
      alert('❌ خطأ في إضافة الواجب: ' + error.message);
    }
  });
  
  // إضافة طالب
  document.getElementById('addStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('studentNameInput').value;
    const email = document.getElementById('studentEmail').value;
    const password = document.getElementById('studentPassword').value;
    const coursesSelect = document.getElementById('studentCoursesSelect');
    const selectedCourses = Array.from(coursesSelect.selectedOptions).map(option => option.value);
    
    if (selectedCourses.length === 0) {
      alert('⚠️ الرجاء اختيار كورس واحد على الأقل');
      return;
    }
    
    try {
      // 1. إنشاء حساب في Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const userId = userCredential.user.uid;
      
      // 2. إضافة بيانات في Firestore
      const studentData = {
        uid: userId,
        name: name,
        email: email,
        role: 'student',
        enrolledCourses: selectedCourses,
        createdAt: new Date().toISOString()
      };
      
      await addDoc(collection(db, 'users'), studentData);
      alert('✅ تم إضافة الطالب بنجاح');
      document.getElementById('addStudentForm').reset();
    } catch (error) {
      console.error('خطأ في إضافة الطالب:', error);
      
      let errorMessage = '❌ خطأ في إضافة الطالب';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = '❌ البريد الإلكتروني مستخدم مسبقاً';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = '❌ البريد الإلكتروني غير صالح';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = '❌ كلمة المرور ضعيفة';
      }
      
      alert(errorMessage);
    }
  });
  
  // عرض تسليمات الواجب
  document.getElementById('submissionAssignmentSelect').addEventListener('change', async (e) => {
    const assignmentId = e.target.value;
    if (!assignmentId) return;
    
    await loadSubmissions(assignmentId);
  });
}

// 🔧 دالة التحقق من رابط Drive
function isValidDriveUrl(url) {
  if (!url) return false;
  
  // تأكد أن الرابط يحتوي على drive.google.com
  if (!url.includes('drive.google.com')) {
    return false;
  }
  
  // تأكد أن الرابط يحتوي على /file/d/ أو /open?id=
  if (!url.includes('/file/d/') && !url.includes('/open?id=')) {
    return false;
  }
  
  return true;
}

// تحميل تسليمات الواجب
async function loadSubmissions(assignmentId) {
  try {
    const submissionsRef = collection(db, 'submissions');
    const q = query(submissionsRef, where('assignmentId', '==', assignmentId));
    const snapshot = await getDocs(q);
    
    const submissionsTable = document.getElementById('submissionsTable');
    
    if (snapshot.empty) {
      submissionsTable.innerHTML = `
        <div class="course-card" style="text-align: center;">
          <i class="fas fa-inbox" style="font-size: 40px; color: var(--card-border); margin-bottom: 15px;"></i>
          <h3 style="color: var(--text-secondary);">لا توجد تسليمات</h3>
          <p style="color: var(--card-border);">لم يسلم أي طالب هذا الواجب بعد</p>
        </div>
      `;
      return;
    }
    
    let tableHTML = `
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>اسم الطالب</th>
              <th>البريد</th>
              <th>رابط الواجب</th>
              <th>تاريخ التسليم</th>
              <th>الدرجة</th>
            </tr>
          </thead>
          <tbody>
    `;
    
    for (const docSnap of snapshot.docs) {
      const submission = docSnap.data();
      
      // جلب بيانات الطالب
      const usersRef = collection(db, 'users');
      const userQuery = query(usersRef, where('email', '==', submission.studentEmail));
      const userSnapshot = await getDocs(userQuery);
      let studentName = submission.studentEmail;
      
      if (!userSnapshot.empty) {
        userSnapshot.forEach(userDoc => {
          studentName = userDoc.data().name || submission.studentEmail;
        });
      }
      
      tableHTML += `
        <tr>
          <td>${studentName}</td>
          <td>${submission.studentEmail}</td>
          <td>
            <a href="${submission.driveUrl}" target="_blank" style="color: var(--secondary);">
              <i class="fas fa-external-link-alt"></i> عرض الواجب
            </a>
          </td>
          <td>${new Date(submission.submittedAt).toLocaleDateString('ar-EG')}</td>
          <td>
            ${submission.grade ? submission.grade + '/100' : 'لم يتم التصحيح'}
          </td>
        </tr>
      `;
    }
    
    tableHTML += `
          </tbody>
        </table>
      </div>
    `;
    
    submissionsTable.innerHTML = tableHTML;
  } catch (error) {
    console.error('خطأ في تحميل التسليمات:', error);
  }
}

// وظائف عامة للعرض
window.editCourse = function(courseId) {
  const newTitle = prompt('أدخل العنوان الجديد للكورس:');
  if (newTitle && newTitle.trim() !== '') {
    updateCourseTitle(courseId, newTitle);
  }
};

async function updateCourseTitle(courseId, newTitle) {
  try {
    await updateDoc(doc(db, 'courses', courseId), {
      title: newTitle
    });
    alert('✅ تم تعديل عنوان الكورس');
    await loadCourses();
  } catch (error) {
    console.error('خطأ في تعديل الكورس:', error);
    alert('❌ خطأ في تعديل الكورس');
  }
}

window.deleteCourse = async function(courseId) {
  if (confirm('⚠️ هل أنت متأكد من حذف هذا الكورس؟ سيتم حذف جميع محاضراته وواجباته أيضاً.')) {
    try {
      // حذف الكورس
      await deleteDoc(doc(db, 'courses', courseId));
      
      // حذف فيديوهات الكورس
      const videosRef = collection(db, 'videos');
      const videosQuery = query(videosRef, where('courseId', '==', courseId));
      const videosSnapshot = await getDocs(videosQuery);
      
      const deletePromises = videosSnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      // حذف واجبات الكورس
      const assignmentsRef = collection(db, 'assignments');
      const assignmentsQuery = query(assignmentsRef, where('courseId', '==', courseId));
      const assignmentsSnapshot = await getDocs(assignmentsQuery);
      
      const deleteAssignments = assignmentsSnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deleteAssignments);
      
      alert('✅ تم حذف الكورس وجميع محتوياته بنجاح');
      await loadCourses();
      await populateCourseSelects();
    } catch (error) {
      console.error('خطأ في حذف الكورس:', error);
      alert('❌ خطأ في حذف الكورس');
    }
  }
};

window.viewCourseDetails = async function(courseId) {
  try {
    // جلب الفيديوهات
    const videosRef = collection(db, 'videos');
    const videosQuery = query(videosRef, where('courseId', '==', courseId));
    const videosSnapshot = await getDocs(videosQuery);
    
    // جلب الواجبات
    const assignmentsRef = collection(db, 'assignments');
    const assignmentsQuery = query(assignmentsRef, where('courseId', '==', courseId));
    const assignmentsSnapshot = await getDocs(assignmentsQuery);
    
    // جلب بيانات الكورس
    const courseDoc = await getDocs(query(collection(db, 'courses'), where('__name__', '==', courseId)));
    let courseTitle = 'الكورس';
    let courseDescription = '';
    
    if (!courseDoc.empty) {
      courseDoc.forEach(doc => {
        courseTitle = doc.data().title;
        courseDescription = doc.data().description;
      });
    }
    
    // عرض النافذة
    const modal = document.getElementById('videosModal');
    const modalContent = modal.querySelector('.modal-content');
    
    let content = `
      <h2><i class="fas fa-book"></i> ${courseTitle}</h2>
      <p style="color: var(--text-secondary); margin-bottom: 20px;">${courseDescription}</p>
    `;
    
    // عرض الفيديوهات
    content += `<h3 style="margin-top: 20px;"><i class="fas fa-video"></i> المحاضرات</h3>`;
    if (videosSnapshot.empty) {
      content += `<p style="color: var(--text-secondary); text-align: center; padding: 20px;">لا توجد محاضرات</p>`;
    } else {
      videosSnapshot.forEach(doc => {
        const video = doc.data();
        const embedUrl = video.driveUrl.includes('/preview') ? 
          video.driveUrl : 
          video.driveUrl.replace('/view', '/preview');
        
        content += `
          <div class="video-item" style="margin-bottom: 30px; background: rgba(255,255,255,0.03); padding: 20px; border-radius: var(--radius);">
            <h4>${video.title}</h4>
            <p style="color: var(--text-secondary); margin: 10px 0;">${video.description}</p>
            <div class="video-frame" style="background: #000; border-radius: 8px; overflow: hidden; margin: 15px 0;">
              <iframe 
                src="${embedUrl}" 
                width="100%" 
                height="400" 
                frameborder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowfullscreen>
              </iframe>
            </div>
            <div style="font-size: 12px; color: var(--card-border);">
              <i class="fas fa-calendar"></i> ${new Date(video.createdAt).toLocaleDateString('ar-EG')}
            </div>
          </div>
        `;
      });
    }
    
    // عرض الواجبات
    content += `<h3 style="margin-top: 30px;"><i class="fas fa-tasks"></i> الواجبات</h3>`;
    if (assignmentsSnapshot.empty) {
      content += `<p style="color: var(--text-secondary); text-align: center; padding: 20px;">لا توجد واجبات</p>`;
    } else {
      assignmentsSnapshot.forEach(doc => {
        const assignment = doc.data();
        const dueDate = new Date(assignment.dueDate);
        const today = new Date();
        const daysDiff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
        
        let statusBadge = '';
        if (daysDiff < 0) {
          statusBadge = `<span class="badge" style="background-color: rgba(239, 68, 68, 0.1); color: var(--danger); margin-right: 10px;">منتهي</span>`;
        } else if (daysDiff <= 3) {
          statusBadge = `<span class="badge" style="background-color: rgba(245, 158, 11, 0.1); color: var(--warning); margin-right: 10px;">${daysDiff} أيام متبقية</span>`;
        }
        
        content += `
          <div class="assignment-card" style="margin-bottom: 15px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <h4 style="margin: 0;">${assignment.title}</h4>
              ${statusBadge}
            </div>
            <p style="color: var(--text-secondary); margin: 10px 0;">${assignment.description}</p>
            <div style="font-size: 14px; color: var(--text-secondary);">
              <i class="fas fa-calendar"></i> موعد التسليم: ${assignment.dueDate}
            </div>
          </div>
        `;
      });
    }
    
    modalContent.innerHTML = `
      <span class="close-modal">&times;</span>
      ${content}
    `;
    
    modal.style.display = 'flex';
  } catch (error) {
    console.error('خطأ في عرض تفاصيل الكورس:', error);
    alert('❌ خطأ في تحميل تفاصيل الكورس');
  }
};

// إعداد النوافذ المنبثقة
function setupModalListeners() {
  const modals = document.querySelectorAll('.modal');
  const closeButtons = document.querySelectorAll('.close-modal');
  
  closeButtons.forEach(button => {
    button.addEventListener('click', () => {
      modals.forEach(modal => {
        modal.style.display = 'none';
      });
    });
  });
  
  window.addEventListener('click', (event) => {
    modals.forEach(modal => {
      if (event.target === modal) {
        modal.style.display = 'none';
      }
    });
  });
}