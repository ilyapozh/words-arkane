import { List, ListItem, ListItemText, Chip, Stack } from '@mui/material';

type Props = {
  words: string[];
};

export default function WordBar({ words }: Props) {
  if (words.length === 0) {
    return <Chip label="No words yet" size="small" />;
  }
  return (
    <Stack spacing={1}>
      <Chip label={`${words.length} collected`} size="small" />
      <List dense sx={{ py: 0 }}>
        {words.map((w, i) => (
          <ListItem key={`${w}-${i}`} sx={{ py: 0 }}>
            <ListItemText primary={w} />
          </ListItem>
        ))}
      </List>
    </Stack>
  );
}
