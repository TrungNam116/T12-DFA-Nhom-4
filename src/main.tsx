import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/vietnamese-400.css';
import { ProjectScreens } from './workbench/ProjectScreens';
import './styles/workbench.css';
import './styles/project-cover.css';
import './styles/lake-workbench.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ProjectScreens/>
  </React.StrictMode>,
);
