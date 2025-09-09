import { List, ListItem, ListItemText, Chip, Paper } from '@mui/material';

type Props = { words: string[] };

export default function WordBar({ words }: Props) {
  if (words.length === 0) {
    return <Chip label="No words yet" size="small" color="default" />;
  }

  return (
    <Paper variant="outlined" sx={{ p: 1, bgcolor: 'background.default' }}>
      <List dense sx={{ py: 0 }}>
        {words.map((w, i) => (
          <ListItem
            key={`${w}-${i}`}
            sx={{
              py: 0.25,
              my: 0.25,
              borderRadius: 1, 
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <ListItemText
              primary={w}
              primaryTypographyProps={{ fontSize: 14, letterSpacing: 0.2 }}
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
