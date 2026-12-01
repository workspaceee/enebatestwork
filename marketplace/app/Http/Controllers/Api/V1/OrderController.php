<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\CartItemsRequest;
use App\Http\Resources\Api\V1\OrderResource;
use App\Models\Order;
use App\Services\CartQuoteService;
use App\Services\CheckoutService;
use App\Services\DemoPaymentService;
use App\Services\KeyRevealService;
use App\Support\ApiException;
use App\Support\ApiResponse;
use App\Support\Prefs;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function quote(CartItemsRequest $request, CartQuoteService $quotes)
    {
        return ApiResponse::ok($quotes->quote($request->validated('items'), Prefs::current()));
    }

    public function checkout(CartItemsRequest $request, CheckoutService $checkout)
    {
        $order = $checkout->create($request->user(), $request->validated('items'), Prefs::current(), $request->validated('expected_total_minor'));

        return ApiResponse::ok((new OrderResource($order->load(['items.digitalKey', 'payments'])))->resolve(), [], 201);
    }

    private function idempotencyKey(Request $request): string
    {
        $key = (string) $request->header('Idempotency-Key');
        if (! preg_match('/^[A-Za-z0-9-]{16,80}$/', $key)) {
            throw new ApiException('IDEMPOTENCY_KEY_REQUIRED', 'Send a unique Idempotency-Key header with each payment attempt.', 422);
        }

        return $key;
    }

    private function own(Request $request, Order $order): Order
    {
        // Scoped lookup: a foreign order is indistinguishable from a missing one.
        abort_unless($request->user()->can('view', $order), 404);

        return $order;
    }

    public function paySucceed(Request $request, Order $order, DemoPaymentService $payments)
    {
        $this->own($request, $order);
        $res = $payments->succeed($order, $this->idempotencyKey($request));

        return ApiResponse::ok((new OrderResource($res['order']->fresh()->load(['items.digitalKey', 'payments'])))->resolve(), ['replayed' => $res['replayed'], 'demo' => true]);
    }

    public function payFail(Request $request, Order $order, DemoPaymentService $payments)
    {
        $this->own($request, $order);
        $payments->fail($order, $this->idempotencyKey($request));

        throw new ApiException('PAYMENT_DECLINED', 'The demo payment was declined (simulated). Nothing was charged. You can try again.', 402);
    }

    public function index(Request $request)
    {
        $orders = $request->user()->orders()->with(['items.digitalKey', 'payments'])->orderByDesc('id')->paginate(10);

        return ApiResponse::ok(OrderResource::collection(collect($orders->items()))->resolve(), ['total' => $orders->total(), 'page' => $orders->currentPage(), 'last_page' => $orders->lastPage()]);
    }

    public function show(Request $request, Order $order)
    {
        $this->own($request, $order);

        return ApiResponse::ok((new OrderResource($order->load(['items.digitalKey', 'payments'])))->resolve());
    }

    public function reveal(Request $request, Order $order, int $item, KeyRevealService $reveals)
    {
        return ApiResponse::ok($reveals->reveal($request->user(), $order, $item));
    }
}
