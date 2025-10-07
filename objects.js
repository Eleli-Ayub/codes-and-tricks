const user = {
  name: 'Alice',
  age: 30,
  isAdmin: false,
};


const makeObjectLowerCase = (obj) => {
  for (const key in obj) {
    if (typeof obj[key] === 'string') {
      obj[key] = obj[key].toLowerCase();
    }
  }
  return obj;
}

// makeObjectLowerCase(user);

// loop over object properties
for (const key in user) {
  console.log(`${key}: ${user[key]}`);
}