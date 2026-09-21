import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import AdminViews from './AdminViews.jsx';

export default function AdminViewsWrapper({ view }) {
  const { 
    courses, 
    setCourses, 
    mocks, 
    setMocks, 
    students, 
    setStudents, 
    activities, 
    setActivities, 
    selectedCourse, 
    setSelectedCourse, 
    activeMock, 
    setActiveMock 
  } = useApp();
  
  const navigate = useNavigate();

  const handleSetView = (newView) => {
    if (newView === 'admin-dashboard') navigate('/admin');
    else if (newView === 'admin-courses') navigate('/admin/courses');
    else if (newView === 'admin-mocks') navigate('/admin/mocks');
    else if (newView === 'admin-students') navigate('/admin/students');
    else if (newView === 'admin-calendar') navigate('/admin/calendar');
    else if (newView === 'admin-alumni') navigate('/admin/alumni');
    else if (newView === 'admin-roles') navigate('/admin/roles');
  };

  return (
    <AdminViews
      view={view}
      setView={handleSetView}
      courses={courses}
      setCourses={setCourses}
      mocks={mocks}
      setMocks={setMocks}
      students={students}
      setStudents={setStudents}
      activities={activities}
      setActivities={setActivities}
      onSelectMock={(mock) => {
        setActiveMock(mock);
        navigate(`/mock-tests/${mock.id}/pre`);
      }}
      onSelectCourse={(course) => {
        setSelectedCourse(course);
        navigate(`/courses/${course.id}`);
      }}
    />
  );
}
