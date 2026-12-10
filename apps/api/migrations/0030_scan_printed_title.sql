-- «سجل الطبعة»: the book's title as its title page prints it, once two owners copied the same words. Set only for
-- books whose catalogue title is in Latin letters (790 of the library scans); the site shows it in their place.
ALTER TABLE scan_items ADD COLUMN printed_title TEXT;
