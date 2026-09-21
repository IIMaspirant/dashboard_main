import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import AspirantViews from './AspirantViews.jsx';

export default function AspirantViewsWrapper({ view }) {
  const { 
    courses, 
    mocks, 
    students, 
    activities, 
    setActivities, 
    selectedCourse, 
    setSelectedCourse, 
    activeMock, 
    setActiveMock, 
    currentUser, 
    authLoading,
    handleLocalSignIn,
    handleLocalSignOut,
    setIsCalcOpen,
    testAttempts,
    recordAttempt
  } = useApp();
  
  const { courseId, mockId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (courseId) {
      const course = courses.find(c => c.id === courseId);
      if (course) {
        setSelectedCourse(course);
      }
    }
  }, [courseId, courses, setSelectedCourse]);

  useEffect(() => {
    if (mockId && mocks.length > 0) {
      const mock = mocks.find(m => String(m.id) === String(mockId));
      if (mock) {
        setActiveMock(mock);
      } else {
        setActiveMock(mocks[0]);
      }
    } else if (!activeMock && mocks.length > 0) {
      setActiveMock(mocks[0]);
    }
  }, [mockId, mocks, activeMock, setActiveMock]);

  const handleSetView = (newView, targetMock) => {
    const mockToUse = targetMock || activeMock || (mocks.length > 0 ? mocks[0] : null);
    if (targetMock) {
      setActiveMock(targetMock);
    }

    if (newView === 'home') navigate(currentUser ? '/dashboard' : '/auth/sign-in');
    else if (newView === 'courses') navigate('/dashboard');
    else if (newView === 'course-detail') navigate('/dashboard');
    else if (newView === 'mock-tests') navigate('/dashboard');
    else if (newView === 'pre-test') navigate(mockToUse ? `/mock-tests/${mockToUse.id}/pre` : '/dashboard');
    else if (newView === 'exam') navigate(mockToUse ? `/mock-tests/${mockToUse.id}/exam` : '/dashboard');
    else if (newView === 'analysis') navigate(mockToUse ? `/mock-tests/${mockToUse.id}/analysis` : '/dashboard');
    else if (newView === 'dashboard') navigate('/dashboard');
    else if (newView === 'auth') navigate('/auth/sign-in');
    else if (newView === 'auth-sign-in') navigate('/auth/sign-in');
  };

  return (
    <AspirantViews
      view={view}
      setView={handleSetView}
      courses={courses}
      mocks={mocks}
      students={students}
      activities={activities}
      setActivities={setActivities}
      selectedCourse={selectedCourse}
      setSelectedCourse={setSelectedCourse}
      activeMock={activeMock || (mocks.length > 0 ? mocks[0] : null)}
      setActiveMock={setActiveMock}
      onStartExam={() => {
        const mId = activeMock?.id || (mocks.length > 0 ? mocks[0].id : "cat-mock-01");
        navigate(`/mock-tests/${mId}/exam`);
      }}
      onOpenCalculator={() => setIsCalcOpen(true)}
      onEnrollCourse={(course) => {
        setSelectedCourse(course);
        navigate('/checkout');
      }}
      currentUser={currentUser}
      authLoading={authLoading}
      onLocalSignIn={handleLocalSignIn}
      onLocalSignOut={handleLocalSignOut}
      testAttempts={testAttempts}
      recordAttempt={recordAttempt}
    />
  );
}
