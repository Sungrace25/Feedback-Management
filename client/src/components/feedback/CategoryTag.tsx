import React from 'react';

export default function CategoryTag({ category }: { category: string }) {
  return (
    <span style={{
      fontSize: 11,
      padding: '2px 8px',
      borderRadius: 4,
      background: '#EFF6FF',
      color: '#1D4ED8',
      border: '1px solid #BFDBFE',
      fontWeight: 500,
    }}>
      {category.replace(/_/g, ' ')}
    </span>
  );
}
