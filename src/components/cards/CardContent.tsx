import React from 'react';
import { CardItem } from '../../types/workspace';
import { BoardCard } from './BoardCard';
import { CommentCard } from './CommentCard';
import { FileCard } from './FileCard';
import { ImageCard } from './ImageCard';
import { LinkCard } from './LinkCard';
import { NoteCard } from './NoteCard';
import { SectionCard } from './SectionCard';
import { SwatchCard } from './SwatchCard';
import { TodoCard } from './TodoCard';

interface CardContentProps {
  card: CardItem;
  isSelected: boolean;
}

export const CardContent: React.FC<CardContentProps> = ({ card, isSelected }) => {
  switch (card.type) {
    case 'note':
      return <NoteCard card={card} isSelected={isSelected} />;
    case 'todo':
      return <TodoCard card={card} />;
    case 'image':
      return <ImageCard card={card} isSelected={isSelected} />;
    case 'link':
      return <LinkCard card={card} />;
    case 'swatch':
      return <SwatchCard card={card} />;
    case 'file':
      return <FileCard card={card} />;
    case 'comment':
      return <CommentCard card={card} />;
    case 'board':
      return <BoardCard card={card} isSelected={isSelected} />;
    case 'section':
      return <SectionCard card={card} isSelected={isSelected} />;
    default:
      return null;
  }
};
