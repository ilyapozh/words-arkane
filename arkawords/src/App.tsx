import { Box, Divider, Typography, useMediaQuery, useTheme } from '@mui/material';
import GameCanvas from './game/GameCanvas';
import WordBar from './ui/WordBar';
import { useState } from 'react';

export default function App() {
  const [collected, setCollected] = useState<string[]>([]);
  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up('md'));
  const rightPanelW = isMdUp ? 320 : 260;

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        bgcolor: 'background.default',
        background:
          'radial-gradient(1200px 600px at 20% 10%, rgba(0,180,255,0.08) 0%, rgba(0,0,0,0) 60%), radial-gradient(900px 900px at 100% 100%, rgba(255,0,140,0.06) 0%, rgba(0,0,0,0) 60%)',
      }}
    >
      {/* Game area (fills remaining width) */}
      <Box sx={{ flex: 1, minWidth: 0, p: { xs: 1.5, md: 2 }, display: 'flex' }}>
        <GameCanvas onCollectWord={(w) => setCollected((c) => [...c, w])} />
      </Box>

      <Divider orientation="vertical" flexItem />

      {/* Right panel */}
      <Box
        sx={{
          width: rightPanelW,
          p: { xs: 1.5, md: 2 },
          bgcolor: 'background.paper',
          backdropFilter: 'blur(4px)',
          borderLeft: '1px solid',
          borderColor: 'divider',
          overflowY: 'auto',
        }}
      >
        <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 700 }}>
          Collected words
        </Typography>
        <WordBar words={collected} />
      </Box>
    </Box>
  );
}
