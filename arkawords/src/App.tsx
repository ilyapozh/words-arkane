import { Box, Divider, Typography } from '@mui/material';
import GameCanvas from './game/GameCanvas';
import WordBar from './ui/WordBar';
import { useState } from 'react';

export default function App() {
  const [collected, setCollected] = useState<string[]>([]);

  return (
    <Box sx={{ height: '100vh', display: 'flex', bgcolor: 'background.default' }}>
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 2 }}>
        <GameCanvas onCollectWord={(w) => setCollected((c) => [...c, w])} />
      </Box>

      <Divider orientation="vertical" flexItem />

      <Box sx={{ width: 300, p: 2, bgcolor: 'background.paper', overflowY: 'auto' }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Collected Words</Typography>
        <WordBar words={collected} />
      </Box>
    </Box>
  );
}
