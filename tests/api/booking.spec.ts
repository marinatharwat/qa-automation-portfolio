import { test, expect, APIRequestContext } from '@playwright/test';

// API under test: https://restful-booker.herokuapp.com  (a public practice API for hotel bookings)
// No browser here: every test sends HTTP requests and checks the status code and the JSON body.

const newBooking = {
  firstname: 'Marina',
  lastname: 'Tharwat',
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
  additionalneeds: 'Breakfast',
};

// ---- helpers ----

async function getToken(request: APIRequestContext): Promise<string> {
  const response = await request.post('/auth', {
    data: { username: 'admin', password: 'password123' },
  });
  return (await response.json()).token;
}

async function createBooking(request: APIRequestContext): Promise<number> {
  const response = await request.post('/booking', { data: newBooking });
  return (await response.json()).bookingid;
}

// ---- tests ----

test.describe('Auth', () => {
  test('POST /auth with valid credentials returns a token', async ({ request }) => {
    const response = await request.post('/auth', {
      data: { username: 'admin', password: 'password123' },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
  });

  test('POST /auth with a wrong password returns "Bad credentials" and no token', async ({ request }) => {
    const response = await request.post('/auth', {
      data: { username: 'admin', password: 'wrong' },
    });

    const body = await response.json();
    expect(body.reason).toBe('Bad credentials');
    expect(body.token).toBeUndefined();
  });

  // Known bug: a failed login should return 401 Unauthorized, but the API returns 200 OK.
  // test.fail() means "this test is expected to fail until the bug is fixed".
  test('BUG: POST /auth with a wrong password should return 401', async ({ request }) => {
    test.fail(true, 'Known bug: API returns 200 for bad credentials');
    const response = await request.post('/auth', {
      data: { username: 'admin', password: 'wrong' },
    });

    expect(response.status()).toBe(401);
  });
});

test.describe('Booking CRUD', () => {
  test('POST /booking creates a booking and returns it with an id', async ({ request }) => {
    const response = await request.post('/booking', { data: newBooking });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.bookingid).toBe('number');
    expect(body.booking).toEqual(newBooking);
  });

  test('GET /booking/:id returns the booking that was created', async ({ request }) => {
    const id = await createBooking(request);

    const response = await request.get(`/booking/${id}`);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(newBooking);
  });

  test('GET /booking list contains the new booking id', async ({ request }) => {
    const id = await createBooking(request);

    const response = await request.get('/booking');

    expect(response.status()).toBe(200);
    const ids = (await response.json()).map((b: { bookingid: number }) => b.bookingid);
    expect(ids).toContain(id);
  });

  test('PUT /booking/:id with a token replaces the whole booking', async ({ request }) => {
    const id = await createBooking(request);
    const token = await getToken(request);
    const updated = { ...newBooking, firstname: 'Mona', totalprice: 300 };

    const response = await request.put(`/booking/${id}`, {
      data: updated,
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(updated);
  });

  test('PATCH /booking/:id with a token changes only the sent fields', async ({ request }) => {
    const id = await createBooking(request);
    const token = await getToken(request);

    const response = await request.patch(`/booking/${id}`, {
      data: { additionalneeds: 'Late checkout' },
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.additionalneeds).toBe('Late checkout');
    expect(body.firstname).toBe(newBooking.firstname); // untouched
  });

  test('PUT /booking/:id without a token is rejected with 403', async ({ request }) => {
    const id = await createBooking(request);

    const response = await request.put(`/booking/${id}`, {
      data: { ...newBooking, firstname: 'Hacker' },
    });

    expect(response.status()).toBe(403);
  });

  test('DELETE /booking/:id with a token removes the booking', async ({ request }) => {
    const id = await createBooking(request);
    const token = await getToken(request);

    const response = await request.delete(`/booking/${id}`, {
      headers: { Cookie: `token=${token}` },
    });
    // This API returns 201 for a delete (unusual; 200 or 204 is the norm)
    expect(response.status()).toBe(201);

    const after = await request.get(`/booking/${id}`);
    expect(after.status()).toBe(404);
  });

  test('GET /booking/:id for an id that does not exist returns 404', async ({ request }) => {
    const response = await request.get('/booking/999999999');

    expect(response.status()).toBe(404);
  });
});
