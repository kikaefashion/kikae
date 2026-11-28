import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCategories } from '@/api/queries/use-categories';
import { useSearch } from '@/api/queries/use-search';
import { DocumentTitle } from '@/components/document-title';
import { useConnectivity } from '@/components/ui/offline-state';
import { SearchBar } from '@/components/ui/search-bar';
import { PAGE_TITLES } from '@/config/titles';

import { BrowseTree } from './browse';
import { ImageSearchResults } from './image-search/image-search-results';
import { SearchByPhoto } from './image-search/search-by-photo';
import { useImageSearch } from './image-search/use-image-search';
import { ResultsGrid } from './results';
import { discoverHref, useDiscoverParams } from './use-discover-params';

/** Discover tab: browse (category tree) and results (search / category). */
export function DiscoverScreen() {
  const params = useDiscoverParams();
  const categories = useCategories();
  const search = useSearch({
    q: params.q,
    category: params.category,
    sub: params.sub,
    type: params.type,
  });
  const connectivity = useConnectivity();
  const offline = connectivity.isConnected === false;
  const imageSearch = useImageSearch();

  const isSearch = params.q.length > 0;
  const isBrowse = !isSearch && !params.category;
  const title = isSearch ? PAGE_TITLES.discoverSearch : PAGE_TITLES.discover;

  // Local input text keeps typing responsive while the URL q lags 300ms.
  // Sync it when the URL q changes externally (TopBar, clear-search, back nav).
  const [text, setText] = useState(params.q);
  const [lastQ, setLastQ] = useState(params.q);
  if (params.q !== lastQ) {
    setLastQ(params.q);
    setText(params.q);
  }

  const commitSearch = (value: string) => {
    imageSearch.clear();
    router.push(
      discoverHref({ q: value.trim() || undefined, filters: params.filters }),
    );
  };

  const searchByText = () => {
    imageSearch.clear();
    router.push('/discover?focus=1' as Href);
  };

  return (
    <>
      <DocumentTitle title={title} />
      <View className="flex-1 bg-canvas">
        <View className="px-16 pt-16">
          <View className="flex-row items-end gap-8">
            <View className="flex-1">
              <SearchBar
                value={text}
                onChangeText={setText}
                onDebouncedChange={commitSearch}
                onSubmit={() => commitSearch(text)}
                autoFocus={params.focus}
              />
            </View>
            <View className="h-48 justify-center">
              <SearchByPhoto onPick={imageSearch.pick} />
            </View>
          </View>
        </View>
        {imageSearch.active ? (
          <ImageSearchResults
            status={imageSearch.status}
            errorKind={imageSearch.errorKind}
            results={imageSearch.results}
            previewUri={imageSearch.previewUri}
            noticeVisible={imageSearch.noticeVisible}
            onCancel={imageSearch.cancel}
            onClear={imageSearch.clear}
            onRetry={imageSearch.retry}
            onSearchText={searchByText}
            onDismissNotice={imageSearch.dismissNotice}
          />
        ) : isBrowse ? (
          <BrowseTree
            categories={categories.data ?? []}
            isLoading={categories.isLoading}
            isError={categories.isError}
            refetch={() => void categories.refetch()}
          />
        ) : (
          <ResultsGrid
            data={search.data}
            categories={categories.data ?? []}
            params={params}
            isLoading={search.isLoading}
            isError={search.isError}
            refetch={() => void search.refetch()}
            offline={offline}
            isSearch={isSearch}
          />
        )}
      </View>
    </>
  );
}
