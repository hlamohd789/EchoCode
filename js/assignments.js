import { 
  db, 
  auth,
  collection,
  addDoc,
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
  
  // تحميل الواجبات
  await loadStudentAssignments(user.email);
  await loadMySubmissions(user.email);
  await populateAssignmentSelect(user.email);
  
  // تسجيل الخروج
  document.getElementById('logoutBtn').addEventListener('click', () => {
    auth.signOut();
    localStorage.clear();
    window.location.href = 'index.html';
  });
  
  // تسليم واجب
  document.getElementById('submitAssignmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitAssignment(user.email);
  });
});

// تحميل واجبات الطالب
async function loadStudentAssignments(studentEmail) {
  try {
    // 1. جلب كورسات الطالب
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', studentEmail));
    const userSnapshot = await getDocs(userQuery);
    
    if (userSnapshot.empty) {
      showNoAssignments();
      return;
    }
    
    let enrolledCourses = [];
    userSnapshot.forEach(doc => {
      const userData = doc.data();
      enrolledCourses = userData.enrolledCourses || [];
    });
    
    // 2. جلب الواجبات الخاصة بهذه الكورسات
    const assignmentsRef = collection(db, 'assignments');
    const assignmentsSnapshot = await getDocs(assignmentsRef);
    
    const assignmentsContainer = document.getElementById('assignmentsContainer');
    const noAssignmentsMessage = document.getElementById('noAssignmentsMessage');
    
    assignmentsContainer.innerHTML = '';
    let foundAssignments = false;
    
    for (const doc of assignmentsSnapshot.docs) {
      const assignment = doc.data();
      
      if (enrolledCourses.includes(assignment.courseId)) {
        foundAssignments = true;
        
        // جلب اسم الكورس
        let courseTitle = 'غير معروف';
        const courseQuery = query(collection(db, 'courses'), where('__name__', '==', assignment.courseId));
        const courseSnapshot = await getDocs(courseQuery);
        
        if (!courseSnapshot.empty) {
          courseSnapshot.forEach(courseDoc => {
            courseTitle = courseDoc.data().title;
          });
        }
        
        // التحقق إذا الواجب مسلم
        const submissionsRef = collection(db, 'submissions');
        const submissionQuery = query(
          submissionsRef, 
          where('assignmentId', '==', doc.id),
          where('studentEmail', '==', studentEmail)
        );
        const submissionSnapshot = await getDocs(submissionQuery);
        const isSubmitted = !submissionSnapshot.empty;
        
        // تحديد حالة الواجب
        const dueDate = new Date(assignment.dueDate);
        const today = new Date();
        const daysDiff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
        
        let statusClass = '';
        let statusText = '';
        
        if (isSubmitted) {
          statusClass = 'success';
          statusText = '<i class="fas fa-check-circle"></i> مسلم';
        } else if (daysDiff < 0) {
          statusClass = 'overdue';
          statusText = '<i class="fas fa-exclamation-circle"></i> منتهي';
        } else if (daysDiff <= 3) {
          statusClass = 'due-soon';
          statusText = `<i class="fas fa-clock"></i> ${daysDiff} أيام متبقية`;
        } else {
          statusText = `<i class="fas fa-clock"></i> ${daysDiff} أيام متبقية`;
        }
        
        const assignmentCard = `
          <div class="assignment-card ${statusClass}">
            <div style="display: flex; justify-content: space-between; align-items: start;">
              <div>
                <h3>${assignment.title}</h3>
                <div class="badge" style="background-color: rgba(99, 102, 241, 0.1); color: var(--primary); margin: 5px 0;">
                  <i class="fas fa-book"></i> ${courseTitle}
                </div>
              </div>
              <div class="badge ${statusClass}" style="background-color: ${
                statusClass === 'success' ? 'rgba(16, 185, 129, 0.1)' : 
                statusClass === 'overdue' ? 'rgba(239, 68, 68, 0.1)' : 
                statusClass === 'due-soon' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(99, 102, 241, 0.1)'
              }; color: ${
                statusClass === 'success' ? 'var(--accent)' : 
                statusClass === 'overdue' ? 'var(--danger)' : 
                statusClass === 'due-soon' ? 'var(--warning)' : 'var(--primary)'
              };">
                ${statusText}
              </div>
            </div>
            
            <p style="color: var(--text-secondary); margin: 15px 0;">${assignment.description}</p>
            
            <div style="display: flex; justify-content: space-between; margin-top: 20px; font-size: 14px;">
              <div style="color: var(--text-secondary);">
                <i class="fas fa-calendar"></i> موعد التسليم: ${assignment.dueDate}
              </div>
              <div>
                ${isSubmitted ? 
                  '<span style="color: var(--accent);"><i class="fas fa-check"></i> تم التسليم</span>' : 
                  '<button class="btn btn-small" onclick="showSubmitForm(\'' + doc.id + '\', \'' + assignment.title + '\')" style="padding: 8px 15px; font-size: 14px;">تسليم الآن</button>'
                }
              </div>
            </div>
          </div>
        `;
        
        assignmentsContainer.innerHTML += assignmentCard;
      }
    }
    
    if (!foundAssignments) {
      showNoAssignments();
    } else {
      noAssignmentsMessage.style.display = 'none';
    }
    
  } catch (error) {
    console.error('خطأ في تحميل الواجبات:', error);
    showNoAssignments();
  }
}

function showNoAssignments() {
  document.getElementById('assignmentsContainer').style.display = 'none';
  document.getElementById('noAssignmentsMessage').style.display = 'block';
}

// تعبئة select الواجبات للتسليم
async function populateAssignmentSelect(studentEmail) {
  try {
    // 1. جلب كورسات الطالب
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', studentEmail));
    const userSnapshot = await getDocs(userQuery);
    
    if (userSnapshot.empty) return;
    
    let enrolledCourses = [];
    userSnapshot.forEach(doc => {
      enrolledCourses = doc.data().enrolledCourses || [];
    });
    
    // 2. جلب الواجبات
    const assignmentsRef = collection(db, 'assignments');
    const assignmentsSnapshot = await getDocs(assignmentsRef);
    
    const select = document.getElementById('assignmentSelect');
    select.innerHTML = '<option value="">اختر واجب...</option>';
    
    for (const doc of assignmentsSnapshot.docs) {
      const assignment = doc.data();
      
      if (enrolledCourses.includes(assignment.courseId)) {
        // التحقق إذا مسلم
        const submissionsRef = collection(db, 'submissions');
        const submissionQuery = query(
          submissionsRef, 
          where('assignmentId', '==', doc.id),
          where('studentEmail', '==', studentEmail)
        );
        const submissionSnapshot = await getDocs(submissionQuery);
        
        if (submissionSnapshot.empty) { // لم يسلم بعد
          // جلب اسم الكورس
          let courseTitle = '';
          const courseQuery = query(collection(db, 'courses'), where('__name__', '==', assignment.courseId));
          const courseSnapshot = await getDocs(courseQuery);
          
          if (!courseSnapshot.empty) {
            courseSnapshot.forEach(courseDoc => {
              courseTitle = courseDoc.data().title;
            });
          }
          
          const option = document.createElement('option');
          option.value = doc.id;
          option.textContent = `${assignment.title} - ${courseTitle}`;
          option.dataset.title = assignment.title;
          select.appendChild(option);
        }
      }
    }
  } catch (error) {
    console.error('خطأ في تعبئة الواجبات:', error);
  }
}

// 🔧 التعديل هنا: تسليم برابط Drive بدل رفع ملف
async function submitAssignment(studentEmail) {
  const assignmentId = document.getElementById('assignmentSelect').value;
  const driveUrl = document.getElementById('driveUrl').value;
  
  if (!assignmentId) {
    alert('⚠️ الرجاء اختيار واجب');
    return;
  }
  
  if (!driveUrl) {
    alert('⚠️ الرجاء إدخال رابط الواجب');
    return;
  }
  
  // 🔧 تحقق من رابط Drive
  if (!isValidDriveUrl(driveUrl)) {
    alert('⚠️ الرابط غير صالح! يجب أن يكون رابط Google Drive صحيح');
    return;
  }
  
  try {
    // جلب بيانات الواجب
    const assignmentSnapshot = await getDocs(
      query(collection(db, 'assignments'), where('__name__', '==', assignmentId))
    );
    
    let assignmentTitle = 'واجب';
    if (!assignmentSnapshot.empty) {
      assignmentSnapshot.forEach(doc => {
        assignmentTitle = doc.data().title;
      });
    }
    
    // إضافة التسليم
    const submissionData = {
      assignmentId: assignmentId,
      assignmentTitle: assignmentTitle,
      studentEmail: studentEmail,
      driveUrl: driveUrl,
      submittedAt: new Date().toISOString(),
      grade: null
    };
    
    await addDoc(collection(db, 'submissions'), submissionData);
    
    alert('✅ تم تسليم الواجب بنجاح');
    document.getElementById('driveUrl').value = '';
    
    // تحديث الصفحة
    await loadStudentAssignments(studentEmail);
    await loadMySubmissions(studentEmail);
    await populateAssignmentSelect(studentEmail);
    
  } catch (error) {
    console.error('خطأ في تسليم الواجب:', error);
    alert('❌ خطأ في تسليم الواجب: ' + error.message);
  }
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

// تحميل تسليمات الطالب
async function loadMySubmissions(studentEmail) {
  try {
    const submissionsRef = collection(db, 'submissions');
    const q = query(submissionsRef, where('studentEmail', '==', studentEmail));
    const snapshot = await getDocs(q);
    
    const submissionsBody = document.getElementById('submissionsBody');
    submissionsBody.innerHTML = '';
    
    if (snapshot.empty) {
      submissionsBody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; color: var(--text-secondary); padding: 40px;">
            <i class="fas fa-inbox" style="font-size: 30px; margin-bottom: 10px; display: block;"></i>
            لا توجد واجبات مسلمة
          </td>
        </tr>
      `;
      return;
    }
    
    for (const doc of snapshot.docs) {
      const submission = doc.data();
      
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${submission.assignmentTitle}</td>
        <td>${new Date(submission.submittedAt).toLocaleDateString('ar-EG')}</td>
        <td>
          <a href="${submission.driveUrl}" target="_blank" style="color: var(--secondary);">
            <i class="fas fa-external-link-alt"></i> عرض الواجب
          </a>
        </td>
        <td>
          ${submission.grade ? 
            `<span style="color: var(--accent); font-weight: bold;">${submission.grade}/100</span>` : 
            '<span style="color: var(--text-secondary);">قيد التصحيح</span>'
          }
        </td>
      `;
      submissionsBody.appendChild(row);
    }
  } catch (error) {
    console.error('خطأ في تحميل التسليمات:', error);
  }
}

// عرض نموذج التسليم (للأزرار داخل الكروت)
window.showSubmitForm = function(assignmentId, assignmentTitle) {
  document.getElementById('assignmentSelect').value = assignmentId;
  document.getElementById('driveUrl').focus();
  
  // تمرير للأسفل للنموذج
  document.querySelector('.submission-form').scrollIntoView({ 
    behavior: 'smooth',
    block: 'center'
  });
  
  // رسالة توضيحية
  document.getElementById('driveUrl').placeholder = `رابط Drive لواجب: ${assignmentTitle}`;
};