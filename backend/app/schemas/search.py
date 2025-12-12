"""Search schemas."""

from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class SearchResultItem(BaseModel):
    """Individual search result item."""
    
    id: str
    type: str  # "ticket", "project", "user", "team", "epic"
    title: str
    description: Optional[str] = None
    url: Optional[str] = None  # Optional URL for navigation


class SearchResponse(BaseModel):
    """Response schema for search results."""
    
    query: str
    results: List[SearchResultItem]
    total: int
