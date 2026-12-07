'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { categoryService } from '@/lib/categoryService';
import { STATIC_CATEGORIES } from '@/lib/staticCategories';
import {
    FaPlus, FaEdit, FaTrash, FaEye, FaEyeSlash,
    FaCloudUploadAlt, FaBox, FaImage,
} from 'react-icons/fa';
import { MdClose } from 'react-icons/md';
import { useToast } from '@/providers/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import {
    Button, IconButton, Card, PageHeader, FilterTabs, SearchInput, Pagination, Modal, ConfirmDialog,
    Field, Input, Textarea, Select, Badge, Alert, Table, Th, Td, trClasses, TableSkeletonRows,
    EmptyState, ErrorState, Skeleton, Spinner, cn,
} from '@/components/ui';

interface Product {
    _id: string;
    name: string;
    category: string;
    price: number;
    originalPrice?: number;
    stock: number;
    description: string;
    images: string[];
    isActive: boolean;
    lowStockThreshold?: number;
}

interface ProductForm {
    name: string;
    category: string;
    price: string;
    originalPrice: string;
    stock: string;
    description: string;
}

const EMPTY_FORM: ProductForm = { name: '', category: '', price: '', originalPrice: '', stock: '', description: '' };

const PAGE_SIZE = 20;

type StatusFilter = 'all' | 'active' | 'hidden';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'hidden', label: 'Hidden' },
];

interface AdminProductsPage {
    products: Product[];
    pagination: { page: number; limit: number; total: number; pages: number };
    counts: Record<StatusFilter, number>;
}

/** Same rule as the server: at or below the product's own threshold (default 10). */
const isLow = (p: Product) => p.stock <= (p.lowStockThreshold ?? 10);

const StockBadge = ({ product }: { product: Product }) => (
    <Badge tone={product.stock === 0 ? 'danger' : isLow(product) ? 'warning' : 'success'}>
        {product.stock === 0 ? 'Out of Stock' : `${product.stock} in stock`}
    </Badge>
);

const Thumb = ({ product, className }: { product: Product; className?: string }) => (
    <div className={cn('bg-canvas rounded-control flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-inset ring-line', className)}>
        {product.images?.[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
        ) : (
            <FaImage className="w-5 h-5 text-[#C0C8D2]" />
        )}
    </div>
);


const ProductsManagement = () => {
    const queryClient = useQueryClient();
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [productForm, setProductForm] = useState<ProductForm>(EMPTY_FORM);
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [existingImages, setExistingImages] = useState<string[]>([]);
    const [dragOver, setDragOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showSuccess, showError } = useToast();
    const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

    // ── admin product list: hidden products included, server-side search and
    //    pagination (HIGH-12). Every query lives under the 'admin-products'
    //    prefix so one invalidation refreshes the list, counts and alerts.
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [page, setPage] = useState(1);
    const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
        queryKey: ['admin-products', 'list', statusFilter, searchQuery, page],
        queryFn: async () => {
            const params: Record<string, string> = { page: String(page), limit: String(PAGE_SIZE), status: statusFilter };
            if (searchQuery) params.search = searchQuery;
            const res = await api.get('/products/admin/all', { params });
            return res.data.data as AdminProductsPage;
        },
        placeholderData: (prev) => prev,
        retry: 1,
    });
    const products = data?.products || [];
    const totalPages = data?.pagination?.pages || 1;
    const counts = data?.counts;

    // If a delete, hide/show, search or filter leaves fewer pages than the one
    // shown (e.g. the only product on page 2 was deleted), move to the last
    // page that exists instead of stranding the admin on an empty page.
    // Adjusted during render (React's "adjust state when data changes"
    // pattern), not in an effect; the condition is false right after.
    const lastPage = data ? Math.max(1, data.pagination?.pages ?? 1) : page;
    if (page > lastPage) setPage(lastPage);

    // Low-stock and out-of-stock alerts: every visible product at or below its
    // own threshold, whatever page or filter is shown (HIGH-08 endpoint).
    const { data: lowStockAll } = useQuery({
        queryKey: ['admin-products', 'low-stock'],
        queryFn: async () => {
            const res = await api.get('/products/admin/low-stock');
            return (res.data.data.products as Product[]).filter(p => p.isActive);
        },
    });

    const handleSearchChange = (val: string) => {
        setSearchInput(val);
        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        searchTimerRef.current = setTimeout(() => {
            setSearchQuery(val.trim());
            setPage(1);
        }, 400);
    };

    useEffect(() => () => { if (searchTimerRef.current) clearTimeout(searchTimerRef.current); }, []);

    /** Applies an optimistic change to every cached list page; returns a snapshot to roll back to. */
    const patchListPages = async (change: (list: Product[]) => Product[]) => {
        await queryClient.cancelQueries({ queryKey: ['admin-products', 'list'] });
        const snapshot = queryClient.getQueriesData<AdminProductsPage>({ queryKey: ['admin-products', 'list'] });
        queryClient.setQueriesData<AdminProductsPage>({ queryKey: ['admin-products', 'list'] }, old =>
            old ? { ...old, products: change(old.products) } : old
        );
        return { snapshot };
    };
    const rollback = (context?: { snapshot: [readonly unknown[], AdminProductsPage | undefined][] }) => {
        context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
    };

    const { data: apiCategories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoryService.getAll,
        staleTime: 5 * 60 * 1000,
    });

    // Show static categories immediately; swap to real data when API responds
    const categories = (apiCategories && apiCategories.length > 0) ? apiCategories : STATIC_CATEGORIES;

    const createMutation = useMutation({
        mutationFn: async (formData: FormData) => {
            const res = await api.post('/products', formData);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-products'] });
            handleCloseModal();
            showSuccess('Product created successfully!');
        },
        onError: (err: any) => {
            showError(
                getApiErrorMessage(err, 'Failed to save product.')
            );
        },

    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, formData }: { id: string; formData: FormData }) => {
            const res = await api.put(`/products/${id}`, formData);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-products'] });
            handleCloseModal();
            showSuccess('Product updated successfully!');
        },
        onError: (err: any) => {
            showError(
                getApiErrorMessage(err, 'Failed to update product.')
            );
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            await api.delete(`/products/${id}`);
        },

        onMutate: (id: string) => patchListPages(list => list.filter(product => product._id !== id)),

        onError: (err, id, context) => {
            rollback(context);
            showError('Failed to delete product.');
        },

        onSuccess: () => {
            showSuccess('Product deleted successfully!');
        },

        // Refresh counts, pagination and alerts from the server.
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
    });

    const toggleMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await api.patch(`/products/${id}/toggle`);
            return res.data;
        },

        onMutate: (id: string) => patchListPages(list =>
            list.map(product =>
                product._id === id
                    ? { ...product, isActive: !product.isActive }
                    : product
            )
        ),

        onError: (err, id, context) => {
            rollback(context);
            showError('Failed to update product status.');
        },

        onSuccess: () => {
            showSuccess('Product status updated successfully!');
        },

        // The Active / Hidden counts and the filtered list change with a toggle.
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
    });

    const addFiles = useCallback((files: FileList | File[]) => {
        const arr = Array.from(files).filter(f => f.type.startsWith('image/'));
        const toAdd = arr.slice(0, 5 - imageFiles.length - existingImages.length);
        setImageFiles(prev => [...prev, ...toAdd]);
        toAdd.forEach(f => {
            const reader = new FileReader();
            reader.onload = e => setImagePreviews(prev => [...prev, e.target?.result as string]);
            reader.readAsDataURL(f);
        });
    }, [imageFiles.length, existingImages.length]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; };
    const handleDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); };
    const removeNewImage = (i: number) => { setImageFiles(prev => prev.filter((_, j) => j !== i)); setImagePreviews(prev => prev.filter((_, j) => j !== i)); };
    const removeExistingImage = (i: number) => setExistingImages(prev => prev.filter((_, j) => j !== i));

    const openAddModal = () => { setProductForm(EMPTY_FORM); setImageFiles([]); setImagePreviews([]); setExistingImages([]); setShowAddModal(true); };
    const openEditModal = (product: Product) => {
        setSelectedProduct(product);
        setProductForm({ name: product.name, category: product.category, price: String(product.price), originalPrice: String(product.originalPrice ?? ''), stock: String(product.stock), description: product.description });
        setImageFiles([]); setImagePreviews([]); setExistingImages(product.images || []);
        setShowEditModal(true);
    };
    const handleCloseModal = () => { setShowAddModal(false); setShowEditModal(false); setSelectedProduct(null); setImageFiles([]); setImagePreviews([]); setExistingImages([]); };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        const fd = new FormData();

        fd.append('name', productForm.name.trim());
        fd.append('category', productForm.category);
        fd.append('price', productForm.price);
        fd.append('stock', productForm.stock);
        fd.append('description', productForm.description.trim());
        if (productForm.originalPrice?.trim()) {
            fd.append('originalPrice', productForm.originalPrice);
        }

        imageFiles.forEach(file => {
            if (file instanceof File && file.size > 0) {
                fd.append('images', file);
            }
        });

        if (showEditModal && existingImages.length > 0) {
            fd.append('existingImages', JSON.stringify(existingImages.filter(url => url?.startsWith('http'))));
        }

        if (showEditModal && selectedProduct?._id) {
            updateMutation.mutate({
                id: selectedProduct._id,
                formData: fd
            });
        } else {
            createMutation.mutate(fd);
        }
    };

    const lowStockProducts = (lowStockAll || []).filter(p => p.stock > 0);
    const outOfStockProducts = (lowStockAll || []).filter(p => p.stock === 0);
    const isSaving = createMutation.isPending || updateMutation.isPending;
    const totalImagesSelected = existingImages.length + imageFiles.length;
    const imageLimitReached = totalImagesSelected >= 5;
    const setField = (key: keyof ProductForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setProductForm(p => ({ ...p, [key]: e.target.value }));

    const toggleButton = (product: Product) => {
        const pending = toggleMutation.isPending && toggleMutation.variables === product._id;
        return (
            <button
                type="button"
                onClick={() => toggleMutation.mutate(product._id)}
                disabled={toggleMutation.isPending}
                title={product.isActive ? 'Visible in the store. Click to hide.' : 'Hidden from the store. Click to show.'}
                className={cn(
                    'inline-flex items-center justify-center gap-1.5 min-w-[88px] h-7 px-2.5 rounded-full text-xs font-semibold ring-1 ring-inset transition-colors duration-150 disabled:cursor-not-allowed',
                    product.isActive
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200',
                )}
            >
                {pending ? <Spinner className="h-3 w-3" /> : product.isActive ? <FaEye className="w-3 h-3" /> : <FaEyeSlash className="w-3 h-3" />}
                {product.isActive ? 'Active' : 'Hidden'}
            </button>
        );
    };

    const rowActions = (product: Product) => (
        <div className="flex items-center justify-end gap-1">
            <IconButton label="Edit" tone="brand" onClick={() => openEditModal(product)}><FaEdit className="h-4 w-4" /></IconButton>
            <IconButton label="Delete" tone="danger" onClick={() => setDeleteTarget(product)}><FaTrash className="h-3.5 w-3.5" /></IconButton>
        </div>
    );

    const imageTile = (src: string, isMain: boolean, onRemove: () => void, isNew: boolean, key: string) => (
        <div key={key} className="relative group w-20 h-20 sm:w-24 sm:h-24">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className={cn('w-full h-full object-cover rounded-control', isNew ? 'ring-2 ring-brand' : 'ring-1 ring-line')} />
            {isMain && <span className="absolute bottom-1 left-1 rounded bg-ink/70 px-1.5 text-[10px] font-semibold text-white">Main</span>}
            <button
                type="button"
                onClick={onRemove}
                aria-label="Remove image"
                className="absolute -top-2 -right-2 w-6 h-6 bg-surface text-red-600 rounded-full shadow-raised ring-1 ring-line flex items-center justify-center transition-opacity sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
                <MdClose className="w-3.5 h-3.5" />
            </button>
        </div>
    );

    return (
        <div>
            <PageHeader
                title="Products Management"
                description="Manage your product inventory, prices and store visibility."
                actions={<Button onClick={openAddModal} leftIcon={<FaPlus className="h-3.5 w-3.5" />}>Add Product</Button>}
            />

            {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                    {lowStockProducts.length > 0 && (
                        <Alert tone="warning" title={`Low Stock Alert: ${lowStockProducts.length} product(s) running low`}>
                            <ul className="mt-1 space-y-0.5">
                                {lowStockProducts.slice(0, 3).map(p => (
                                    <li key={p._id} className="flex justify-between gap-3">
                                        <span className="truncate">{p.name}</span>
                                        <span className="font-semibold shrink-0">{p.stock} left</span>
                                    </li>
                                ))}
                            </ul>
                        </Alert>
                    )}
                    {outOfStockProducts.length > 0 && (
                        <Alert tone="danger" title={`Out of Stock: ${outOfStockProducts.length} product(s)`}>
                            <ul className="mt-1 space-y-0.5">
                                {outOfStockProducts.slice(0, 3).map(p => (
                                    <li key={p._id} className="truncate">{p.name}</li>
                                ))}
                            </ul>
                        </Alert>
                    )}
                </div>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-col gap-3 p-4 border-b border-line sm:flex-row sm:items-center sm:justify-between">
                    <FilterTabs
                        label="Filter products by status"
                        value={statusFilter}
                        onChange={(v) => { setStatusFilter(v); setPage(1); }}
                        options={STATUS_OPTIONS.map(o => ({ ...o, count: counts?.[o.value] ?? 0 }))}
                    />
                    <SearchInput
                        label="Search products"
                        placeholder="Search products..."
                        value={searchInput}
                        maxLength={100}
                        onChange={e => handleSearchChange(e.target.value)}
                        containerClassName="w-full sm:w-72"
                    />
                </div>

                {isError ? (
                    // A failed request must not read as an empty catalogue.
                    <ErrorState message={getApiErrorMessage(error, "Couldn't load products.")} onRetry={() => refetch()} retrying={isFetching} />
                ) : !isLoading && products.length === 0 ? (
                    <EmptyState
                        icon={<FaBox />}
                        title="No products found"
                        description={searchQuery || statusFilter !== 'all' ? 'Try a different search or filter.' : 'Add your first product to start selling.'}
                        action={!searchQuery && statusFilter === 'all'
                            ? <Button onClick={openAddModal} leftIcon={<FaPlus className="h-3.5 w-3.5" />}>Add Product</Button>
                            : undefined}
                    />
                ) : (
                    <>
                        <Table className={cn('hidden md:block transition-opacity duration-150', isFetching && !isLoading && 'opacity-70')}>
                            <thead>
                                <tr>
                                    <Th>Product</Th>
                                    <Th>Category</Th>
                                    <Th align="right">Price</Th>
                                    <Th align="center">Stock</Th>
                                    <Th align="center">Status</Th>
                                    <Th align="right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? <TableSkeletonRows rows={6} cols={6} /> : products.map(product => (
                                    <tr key={product._id} className={trClasses}>
                                        <Td>
                                            <div className="flex items-center gap-3">
                                                <Thumb product={product} className="w-12 h-12" />
                                                <div className="min-w-0">
                                                    <p className="font-medium text-ink line-clamp-1">{product.name}</p>
                                                    <p className="text-xs text-muted font-mono">ID: {product._id.slice(-6)}</p>
                                                </div>
                                            </div>
                                        </Td>
                                        <Td className="text-ink-soft">{product.category}</Td>
                                        <Td align="right" className="whitespace-nowrap">
                                            <span className="font-semibold text-ink tabular-nums">৳{product.price}</span>
                                            {!!product.originalPrice && product.originalPrice > product.price && (
                                                <span className="block text-xs text-muted line-through tabular-nums">৳{product.originalPrice}</span>
                                            )}
                                        </Td>
                                        <Td align="center"><StockBadge product={product} /></Td>
                                        <Td align="center">{toggleButton(product)}</Td>
                                        <Td align="right">{rowActions(product)}</Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>

                        <ul className="md:hidden divide-y divide-line">
                            {isLoading
                                ? Array.from({ length: 5 }).map((_, i) => <li key={i} className="p-4"><Skeleton className="h-16 w-full" /></li>)
                                : products.map(product => (
                                    <li key={product._id} className="flex gap-3 p-4">
                                        <Thumb product={product} className="w-16 h-16" />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="font-medium text-ink line-clamp-2 leading-snug">{product.name}</p>
                                                    <p className="text-xs text-muted">{product.category}</p>
                                                </div>
                                                <p className="font-semibold text-ink tabular-nums shrink-0">৳{product.price}</p>
                                            </div>
                                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                                <StockBadge product={product} />
                                                {toggleButton(product)}
                                                <div className="ml-auto">{rowActions(product)}</div>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                        </ul>
                    </>
                )}

                {!isError && totalPages > 1 && (
                    <div className="border-t border-line px-4 py-3">
                        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} busy={isFetching} />
                    </div>
                )}
            </Card>

            {/* Add / Edit Modal */}
            <Modal
                open={showAddModal || showEditModal}
                onClose={handleCloseModal}
                dismissible={!isSaving}
                size="lg"
                title={showEditModal ? 'Edit Product' : 'Add New Product'}
                description={showEditModal ? 'Changes are visible in the store as soon as you save.' : 'Fields marked * are required.'}
                footer={
                    <>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={isSaving}>Cancel</Button>
                        <Button
                            type="submit"
                            form="product-form"
                            disabled={isSaving || (totalImagesSelected === 0 && !showEditModal)}
                            loading={isSaving}
                            loadingText="Saving..."
                        >
                            {showEditModal ? 'Update Product' : 'Add Product'}
                        </Button>
                    </>
                }
            >
                <form id="product-form" onSubmit={handleSave} className="space-y-5">
                    {/* Basic info */}
                    <Field label="Product Name" required>
                        {(f) => <Input id={f.id} value={productForm.name} onChange={setField('name')} required placeholder="e.g. Handwoven Jute Rug" />}
                    </Field>

                    <Field label="Category" required>
                        {(f) => (
                            <Select id={f.id} value={productForm.category} onChange={setField('category')} required>
                                <option value="" disabled>Select a category</option>
                                {categories.filter((c: any) => c.isActive).map((cat: any) => (
                                    <optgroup key={cat._id} label={cat.name}>
                                        <option value={cat.name}>{cat.name}</option>
                                        {cat.subCategories.filter((s: any) => s.isActive).map((sub: any) => (
                                            <option key={sub._id} value={sub.name}>&nbsp;&nbsp;↳ {sub.name}</option>
                                        ))}
                                    </optgroup>
                                ))}
                            </Select>
                        )}
                    </Field>

                    {/* Pricing & stock */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Field label="Sale Price (৳)" required>
                            {(f) => <Input id={f.id} type="number" inputMode="numeric" value={productForm.price} onChange={setField('price')} required min="0" step="1" placeholder="0" />}
                        </Field>
                        <Field label="Original Price (৳)" hint="Shown struck through">
                            {(f) => <Input id={f.id} aria-describedby={f.describedBy} type="number" inputMode="numeric" value={productForm.originalPrice} onChange={setField('originalPrice')} min="0" step="1" placeholder="Optional" />}
                        </Field>
                        <Field label="Stock" required>
                            {(f) => <Input id={f.id} type="number" inputMode="numeric" value={productForm.stock} onChange={setField('stock')} required min="0" placeholder="0" />}
                        </Field>
                    </div>

                    <Field label="Description" required>
                        {(f) => <Textarea id={f.id} value={productForm.description} onChange={setField('description')} required rows={4} placeholder="Materials, size, care instructions…" />}
                    </Field>

                    {/* Images */}
                    <div className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between">
                            <span className="text-sm font-medium text-ink">
                                Product Images{!showEditModal && <span className="text-brand ml-0.5" aria-hidden>*</span>}
                            </span>
                            <span className="text-xs text-muted tabular-nums">{totalImagesSelected}/5</span>
                        </div>
                        <div
                            role="button"
                            tabIndex={imageLimitReached ? -1 : 0}
                            aria-disabled={imageLimitReached}
                            aria-label="Upload product images"
                            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={handleDrop}
                            onClick={() => !imageLimitReached && fileInputRef.current?.click()}
                            onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !imageLimitReached) { e.preventDefault(); fileInputRef.current?.click(); } }}
                            className={cn(
                                'border-2 border-dashed rounded-card px-6 py-6 flex flex-col items-center gap-2 text-center transition-colors duration-150 select-none',
                                dragOver ? 'border-brand bg-brand-soft'
                                    : imageLimitReached ? 'border-line bg-canvas cursor-not-allowed opacity-60'
                                        : 'border-[#C0C8D2] cursor-pointer hover:border-brand hover:bg-brand-soft/50',
                            )}
                        >
                            <FaCloudUploadAlt className="w-8 h-8 text-brand" />
                            <p className="text-sm font-medium text-ink">{imageLimitReached ? 'Maximum 5 images reached' : 'Drop images here or click to browse'}</p>
                            <p className="text-xs text-muted">JPG, PNG, WEBP · max 5 MB each · the first image is the main one</p>
                            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
                        </div>
                        {(existingImages.length > 0 || imagePreviews.length > 0) && (
                            <div className="flex flex-wrap gap-3 pt-2">
                                {existingImages.map((url, i) => imageTile(url, i === 0, () => removeExistingImage(i), false, `e-${i}`))}
                                {imagePreviews.map((src, i) => imageTile(src, existingImages.length === 0 && i === 0, () => removeNewImage(i), true, `n-${i}`))}
                            </div>
                        )}
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (deleteTarget) deleteMutation.mutate(deleteTarget._id);
                    setDeleteTarget(null);
                }}
                title="Delete Product?"
                description={<>&ldquo;{deleteTarget?.name}&rdquo; will be removed permanently. This action cannot be undone.</>}
                confirmLabel="Delete"
            />
        </div>
    );
};

export default ProductsManagement;
