import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/vietnamese-400.css';
import { ProjectScreens } from './ui/screens/ProjectScreens';
import './ui/styles/workbench.css';
import './ui/styles/project-cover.css';
import './ui/styles/lake-workbench.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ProjectScreens/>
  </React.StrictMode>,
);
